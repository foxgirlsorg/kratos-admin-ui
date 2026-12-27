import { readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import Ajv from "ajv";
import addFormats from "ajv-formats";
import { env } from "./env";
import { listIdentities } from "./kratos";
import { fixIdentities } from "./schema-fix";
import hydraSchema from "./schemas/hydra.json";
import kratosSchema from "./schemas/kratos.json";
import { writeData } from "./store";

export type Service = "kratos" | "hydra";
type Json = any;

export class ConfigError extends Error {}

export const MASK = "********";
const SECRET_KEY = /^(client_secret|connection_uri|apple_private_key|password|api_key|secret|token)$/i;
// Database, key material and the listeners this panel relies on: never writable from the browser.
export const LOCKED = ["dsn", "secrets", "ciphers", "serve.public.host", "serve.public.port", "serve.admin.host", "serve.admin.port"];

const file = (service: Service) => path.join(env.oryConfigDir, service, `${service}.json`);
const read = (service: Service): Json => JSON.parse(readFileSync(file(service), "utf8"));
const isObject = (value: unknown): value is Record<string, Json> => !!value && typeof value === "object" && !Array.isArray(value);

/** Only strings are hidden: `password` is also the name of a whole section of settings. */
function mask(value: Json, keys: string[] = []): Json {
	if (Array.isArray(value)) return value.map((item) => mask(item, keys));
	if (isObject(value)) return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, mask(v, [...keys, k])]));
	const key = keys[keys.length - 1] || "";
	const secret = keys[0] === "secrets" || SECRET_KEY.test(key) || (key === "value" && keys.includes("auth"));
	return secret && typeof value === "string" && value ? MASK : value;
}

const at = (object: Json, keys: string[]) => keys.reduce((node, key) => node?.[key], object);

/** Replaces one setting with the stored one, removing it when nothing is stored. */
function keep(next: Json, previous: Json, keys: string[]) {
	const stored = at(previous, keys);
	const parents = keys.slice(0, -1);
	const last = keys[keys.length - 1];
	if (stored === undefined) {
		const node = at(next, parents);
		if (isObject(node)) delete node[last];
		return;
	}
	let node = next;
	for (const key of parents) {
		if (!isObject(node[key])) node[key] = {};
		node = node[key];
	}
	node[last] = stored;
}

/** Puts stored secrets back wherever the browser returned the mask. List entries are matched by their id. */
function restore(next: Json, previous: Json): Json {
	if (next === MASK) {
		if (typeof previous !== "string") throw new ConfigError("A masked value has no stored counterpart: type the secret again.");
		return previous;
	}
	if (Array.isArray(next)) {
		return next.map((item, index) => {
			const match = isObject(item) && item.id ? (previous || []).find((old: Json) => old?.id === item.id) : previous?.[index];
			return restore(item, match);
		});
	}
	if (isObject(next)) return Object.fromEntries(Object.entries(next).map(([k, v]) => [k, restore(v, previous?.[k])]));
	return next;
}

/** The published schemas point at shared fragments that are not shipped with them, and demand values we pass by environment. */
function prepared(schema: Json): Json {
	const walk = (node: Json): Json => {
		if (Array.isArray(node)) return node.map(walk);
		if (!isObject(node)) return node;
		if (typeof node.$ref === "string" && !node.$ref.startsWith("#")) return {};
		return Object.fromEntries(
			Object.entries(node)
				.filter(([k]) => k !== "$id" && k !== "$schema")
				.map(([k, v]) => [k, walk(v)]),
		);
	};
	const copy = walk(schema);
	if (Array.isArray(copy.required)) copy.required = copy.required.filter((name: string) => name !== "dsn");
	return copy;
}

const ajv = new Ajv({ strict: false, allErrors: true, validateFormats: false });
addFormats(ajv);
const validators: Record<Service, ReturnType<typeof ajv.compile>> = {
	kratos: ajv.compile(prepared(kratosSchema)),
	hydra: ajv.compile(prepared(hydraSchema)),
};

function smtpParts(uri: string) {
	try {
		const url = new URL(uri);
		return {
			scheme: url.protocol.replace(":", ""),
			host: url.hostname,
			port: url.port,
			user: decodeURIComponent(url.username),
			password: url.password ? MASK : "",
		};
	} catch {
		return { scheme: "smtps", host: "", port: "465", user: "", password: "" };
	}
}

function smtpUri(input: Json, previous: string): string {
	let password = String(input.password || "");
	if (password === MASK) password = previous ? decodeURIComponent(new URL(previous).password) : "";
	if (!/^[\w.-]+$/.test(input.host || "")) throw new ConfigError("Mail host is not a valid host name.");
	const scheme = input.scheme === "smtp" ? "smtp" : "smtps";
	const login = input.user ? `${encodeURIComponent(input.user)}:${encodeURIComponent(password)}@` : "";
	return `${scheme}://${login}${input.host}:${Number(input.port) || 465}/`;
}

export function loadForEditing() {
	const kratos = read("kratos");
	return {
		kratos: mask(kratos),
		hydra: mask(read("hydra")),
		smtp: smtpParts(kratos.courier?.smtp?.connection_uri || ""),
		schemas: { kratos: kratosSchema, hydra: hydraSchema },
		locked: LOCKED,
	};
}

export async function save(service: Service, config: Json, smtp?: Json) {
	if (!isObject(config)) throw new ConfigError("The configuration must be a JSON object.");
	const previous = read(service);
	// Locked settings come from disk, whatever the browser sent.
	for (const locked of LOCKED) keep(config, previous, locked.split("."));
	const next = restore(config, previous);
	if (service === "kratos" && smtp) {
		next.courier = { ...next.courier, smtp: { ...next.courier?.smtp, connection_uri: smtpUri(smtp, previous.courier?.smtp?.connection_uri || "") } };
	}

	const validate = validators[service];
	if (!validate(next)) {
		const problems = (validate.errors || []).slice(0, 5).map((e) => `${e.instancePath || "/"} ${e.message}`);
		throw new ConfigError(`Rejected by the ${service} schema: ${problems.join("; ")}`);
	}

	const backup = `backups/${service}-${new Date().toISOString().replace(/[:.]/g, "-")}.json`;
	writeData(backup, readFileSync(file(service)));
	// Written in place so that owner and mode stay, and the service's file watcher sees it.
	writeFileSync(file(service), `${JSON.stringify(next, null, 2)}\n`);

	await new Promise((resolve) => setTimeout(resolve, 2500));
	const base = service === "kratos" ? env.kratosAdmin : env.hydraAdmin;
	const healthy = await fetch(`${base}/health/alive`, { cache: "no-store" }).then(
		(r) => r.ok,
		() => false,
	);
	return { ok: true, healthy, backup };
}

// Identity schemas, claim mappers and message templates that sit next to the configuration file.
const EDITABLE = /^[\w-]+(\.[\w-]+)*\.(json|jsonnet|gotmpl)$/;
const folder = () => path.join(env.oryConfigDir, "kratos");
const editable = (name: string) => EDITABLE.test(name) && name !== "kratos.json";

export const listFiles = () =>
	readdirSync(folder())
		.filter(editable)
		.sort()
		.map((name) => ({ name, content: readFileSync(path.join(folder(), name), "utf8") }));

export async function saveFile(name: string, content: string) {
	if (!editable(name)) throw new ConfigError("Only .json, .jsonnet and .gotmpl files next to the configuration can be edited.");
	if (content.length > 200_000) throw new ConfigError("The file is too large.");
	if (name.endsWith(".json")) {
		try {
			JSON.parse(content);
		} catch (error) {
			throw new ConfigError(`Not valid JSON: ${(error as Error).message}`);
		}
	}
	const target = path.join(folder(), name);
	try {
		writeData(`backups/${new Date().toISOString().replace(/[:.]/g, "-")}-${name}`, readFileSync(target));
	} catch {} // a new file has nothing to keep
	writeFileSync(target, content);

	const types: string[] = (read("kratos").identity?.schemas || [])
		.filter((entry: Json) => entry.url?.endsWith(`/${name}`))
		.map((entry: Json) => entry.id);
	if (!types.length) return { ok: true };
	try {
		return { ok: true, ...(await fixIdentities(types, JSON.parse(content))) };
	} catch (error) {
		// The file is saved by now; say that the accounts were not checked.
		return { ok: true, fixed: 0, failed: [(error as Error).message] };
	}
}

// A user type is an identity schema: a file next to the configuration, listed in kratos.json.
const ownSchemaFile = (id: string) => `type-${id}.schema.json`;

/** Starts a new type as a copy of the default one, so that signing in keeps working for it. */
export async function addUserType(title: string) {
	const id = title
		.trim()
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, "-")
		.replace(/^-+|-+$/g, "")
		.slice(0, 40);
	if (!id) throw new ConfigError("Give the type a name with letters or digits.");
	const kratos = read("kratos");
	const schemas: Json[] = kratos.identity?.schemas || [];
	if (schemas.some((entry) => entry.id === id)) throw new ConfigError("There is already a type with that name.");
	const base = schemas.find((entry) => entry.id === kratos.identity.default_schema_id) || schemas[0];
	const source = /^file:\/\/.*\/([^/]+)$/.exec(base?.url || "")?.[1];
	if (!source || !editable(source)) throw new ConfigError("The default type is not a file next to the configuration, so it cannot be copied.");

	const schema = JSON.parse(readFileSync(path.join(folder(), source), "utf8"));
	schema.$id = `${String(schema.$id || "urn:user-type/").replace(/[^/]*$/, "")}${id}`;
	schema.title = title.trim().slice(0, 60);
	await saveFile(ownSchemaFile(id), `${JSON.stringify(schema, null, 2)}\n`);
	kratos.identity.schemas = [...schemas, { id, url: base.url.replace(/[^/]+$/, ownSchemaFile(id)) }];
	return { ...(await save("kratos", kratos)), id };
}

export async function removeUserType(id: string) {
	const kratos = read("kratos");
	const schemas: Json[] = kratos.identity?.schemas || [];
	const entry = schemas.find((schema) => schema.id === id);
	if (!entry) throw new ConfigError("There is no such type.");
	if (id === kratos.identity.default_schema_id) throw new ConfigError("People who sign up get this type, so it stays.");
	const users = (await listIdentities()).filter((user) => user.schema_id === id).length;
	if (users) throw new ConfigError(`${users} account(s) still have this type. Delete them first.`);
	kratos.identity.schemas = schemas.filter((schema) => schema !== entry);
	const result = await save("kratos", kratos);
	// Only files made here are removed, and a copy is kept.
	if (entry.url.endsWith(`/${ownSchemaFile(id)}`)) {
		const file = path.join(folder(), ownSchemaFile(id));
		writeData(`backups/${new Date().toISOString().replace(/[:.]/g, "-")}-${ownSchemaFile(id)}`, readFileSync(file));
		rmSync(file, { force: true });
	}
	return result;
}
