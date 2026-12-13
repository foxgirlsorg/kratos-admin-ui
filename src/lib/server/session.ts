import { env } from "./env";
import { getIdentity, hasSession, type Identity, isActiveAdmin } from "./kratos";
import { oidcEnabled, readCookie, SESSION_COOKIE, unseal } from "./oidc";

export type Gate = { status: "ok"; identity: Identity } | { status: "anonymous" | "second-factor" | "forbidden" };

const judge = (identity: Identity): Gate => (isActiveAdmin(identity) ? { status: "ok", identity } : { status: "forbidden" });

/** The panel's own cookie, honoured only while the account still has a session in Kratos. */
async function checkPanelSession(cookie: string): Promise<Gate> {
	const session = unseal<{ sub: string }>("session", readCookie(cookie, SESSION_COOKIE));
	if (!session || !(await hasSession(session.sub))) return { status: "anonymous" };
	return judge(await getIdentity(session.sub));
}

/** Who is asking: by the panel's cookie when it signs in through Hydra, otherwise by the Kratos session cookie. */
export async function checkAccess(cookie: string): Promise<Gate> {
	if (!cookie) return { status: "anonymous" };
	if (oidcEnabled()) return checkPanelSession(cookie);
	const response = await fetch(`${env.kratosPublic}/sessions/whoami`, {
		headers: { cookie, accept: "application/json" },
		cache: "no-store",
	});
	// 403: signed in with a password, but this account also requires its second factor.
	if (response.status === 403) return { status: "second-factor" };
	if (!response.ok) return { status: "anonymous" };
	const session = await response.json();
	return judge(await getIdentity(session.identity.id));
}
