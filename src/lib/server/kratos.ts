import { adminRole } from "./admin-role";
import { env } from "./env";

export interface Identity {
	id: string;
	state?: string;
	schema_id: string;
	traits: Record<string, unknown>;
	metadata_admin?: Record<string, unknown> | null;
}

export const rolesOf = (identity: Identity): string[] => {
	const roles = identity.metadata_admin?.roles;
	return Array.isArray(roles) ? roles.filter((role): role is string => typeof role === "string") : [];
};

export const isActiveAdmin = (identity: Identity) => identity.state !== "inactive" && rolesOf(identity).includes(adminRole());

/** Kratos' own reason for refusing, such as a trait the schema does not allow. */
async function refusal(response: Response) {
	const { error } = await response.json().catch(() => ({ error: undefined }));
	return new Error(error?.reason || error?.message || `Kratos answered ${response.status}`);
}

async function admin<T>(path: string, init?: RequestInit): Promise<T> {
	const response = await fetch(`${env.kratosAdmin}${path}`, {
		...init,
		cache: "no-store",
		headers: { "content-type": "application/json", accept: "application/json", ...init?.headers },
	});
	if (!response.ok) throw await refusal(response);
	return (await response.json()) as T;
}

export const getIdentity = (id: string) => admin<Identity>(`/admin/identities/${encodeURIComponent(id)}`);

/** Signing out everywhere, or revoking someone's sessions, must also close the panel to them. */
export const hasSession = async (id: string) =>
	(await admin<unknown[] | null>(`/admin/identities/${encodeURIComponent(id)}/sessions?active=true&page_size=1`))?.length === 1;

export async function listIdentities(): Promise<Identity[]> {
	const all: Identity[] = [];
	let token = "";
	for (let page = 0; page < 100; page++) {
		const response = await fetch(`${env.kratosAdmin}/admin/identities?page_size=250${token}`, { cache: "no-store" });
		if (!response.ok) throw await refusal(response);
		all.push(...((await response.json()) as Identity[]));
		const next = /[?&]page_token=([^&>]+)[^>]*>;\s*rel="next"/.exec(response.headers.get("link") || "");
		if (!next) break;
		token = `&page_token=${next[1]}`;
	}
	return all;
}

/** True when this identity is the only one that can still open the panel. */
export async function isLastAdmin(id: string): Promise<boolean> {
	const admins = (await listIdentities()).filter(isActiveAdmin);
	return admins.length === 1 && admins[0].id === id;
}

export async function setRoles(id: string, roles: string[]) {
	const identity = await getIdentity(id);
	await admin(`/admin/identities/${encodeURIComponent(id)}`, {
		method: "PATCH",
		body: JSON.stringify([{ op: "add", path: "/metadata_admin", value: { ...identity.metadata_admin, roles } }]),
	});
}

export const removeTraits = (id: string, pointers: string[]) =>
	admin(`/admin/identities/${encodeURIComponent(id)}`, {
		method: "PATCH",
		body: JSON.stringify(pointers.map((path) => ({ op: "remove", path }))),
	});
