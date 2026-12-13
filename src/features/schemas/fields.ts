/** Reading and changing the profile fields of a Kratos identity schema, without touching what the editor does not show. */
export type Json = any;

export const FIELD_TYPES = [
	["text", "Text", { type: "string" }],
	["email", "E-mail", { type: "string", format: "email" }],
	["url", "Web address", { type: "string", format: "uri" }],
	["number", "Number", { type: "number" }],
	["boolean", "Yes / no", { type: "boolean" }],
] as const;

export const typeName = (field: Json): string => {
	if (field.type === "string") return field.format === "email" ? "E-mail" : field.format === "uri" ? "Web address" : "Text";
	if (field.type === "number" || field.type === "integer") return "Number";
	if (field.type === "boolean") return "Yes / no";
	return "Advanced (edit the JSON)";
};

export const traitsOf = (schema: Json): Json => schema?.properties?.traits || {};
export const fieldsOf = (schema: Json): [string, Json][] => Object.entries(traitsOf(schema).properties || {});
export const isRequired = (schema: Json, key: string): boolean => (traitsOf(schema).required || []).includes(key);

export const signsIn = (field: Json): boolean => !!field["ory.sh/kratos"]?.credentials?.password?.identifier;
export const usedForMail = (field: Json): boolean => !!(field["ory.sh/kratos"]?.verification || field["ory.sh/kratos"]?.recovery);
/** Fields Kratos itself relies on cannot be taken away. */
export const isProtected = (field: Json): boolean =>
	usedForMail(field) || Object.values(field["ory.sh/kratos"]?.credentials || {}).some((use: Json) => use?.identifier || use?.account_name);

export const keyFor = (label: string) =>
	label
		.trim()
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, "_")
		.replace(/^_+|_+$/g, "")
		.slice(0, 40);

const changed = (schema: Json, edit: (traits: Json) => void): Json => {
	const next = structuredClone(schema);
	edit(next.properties.traits);
	return next;
};

export const setLabel = (schema: Json, key: string, title: string) =>
	changed(schema, (traits) => {
		traits.properties[key].title = title;
	});

export const setRequired = (schema: Json, key: string, required: boolean) =>
	changed(schema, (traits) => {
		const rest = (traits.required || []).filter((name: string) => name !== key);
		traits.required = required ? [...rest, key] : rest;
		if (!traits.required.length) delete traits.required;
	});

export const setSignsIn = (schema: Json, key: string, on: boolean) =>
	changed(schema, (traits) => {
		const field = traits.properties[key];
		const kratos = field["ory.sh/kratos"] || {};
		const credentials = kratos.credentials || {};
		const password = { ...credentials.password };
		if (on) password.identifier = true;
		else delete password.identifier;
		if (Object.keys(password).length) credentials.password = password;
		else delete credentials.password;
		if (Object.keys(credentials).length) kratos.credentials = credentials;
		else delete kratos.credentials;
		if (Object.keys(kratos).length) field["ory.sh/kratos"] = kratos;
		else delete field["ory.sh/kratos"];
	});

export const addField = (schema: Json, label: string, type: string) =>
	changed(schema, (traits) => {
		const [, , shape] = FIELD_TYPES.find(([id]) => id === type) || FIELD_TYPES[0];
		traits.properties = { ...traits.properties, [keyFor(label)]: { ...shape, title: label.trim() } };
	});

export const removeField = (schema: Json, key: string) =>
	changed(schema, (traits) => {
		delete traits.properties[key];
		if (traits.required) traits.required = traits.required.filter((name: string) => name !== key);
		if (!traits.required?.length) delete traits.required;
	});
