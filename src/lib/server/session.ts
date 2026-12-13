import { env } from "./env";
import { getIdentity, type Identity, isActiveAdmin } from "./kratos";

export type Gate = { status: "ok"; identity: Identity } | { status: "anonymous" | "second-factor" | "forbidden" };

/** Who is asking, judged only by the Kratos session cookie. */
export async function checkAccess(cookie: string): Promise<Gate> {
	if (!cookie) return { status: "anonymous" };
	const response = await fetch(`${env.kratosPublic}/sessions/whoami`, {
		headers: { cookie, accept: "application/json" },
		cache: "no-store",
	});
	// 403: signed in with a password, but this account also requires its second factor.
	if (response.status === 403) return { status: "second-factor" };
	if (!response.ok) return { status: "anonymous" };
	const session = await response.json();
	const identity = await getIdentity(session.identity.id);
	return isActiveAdmin(identity) ? { status: "ok", identity } : { status: "forbidden" };
}
