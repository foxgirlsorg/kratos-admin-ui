import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { env } from "./env";

/**
 * Sign-in for a panel on its own domain, where the Kratos cookie never arrives: an authorization code flow against
 * Hydra, which hands the actual sign-in to Kratos. The result is kept in a signed cookie on the panel's origin.
 */
export const oidcEnabled = () => !!(env.oidcClientId && env.oidcClientSecret);

export const SESSION_COOKIE = "panel_session";
export const FLOW_COOKIE = "panel_flow";
export const SESSION_SECONDS = 2 * 60 * 60;

export const panelPage = (path: string) => `${env.panelUrl}${env.basePath}${path}`;

export const cookieOptions = (maxAge: number) => ({
	httpOnly: true,
	secure: env.panelUrl.startsWith("https:"),
	sameSite: "lax" as const,
	path: env.basePath || "/",
	maxAge,
});

const mac = (body: string) => createHmac("sha256", `panel-cookie:${env.oidcClientSecret}`).update(body).digest("base64url");

/** Signed, not encrypted: it holds nothing the browser may not read. */
export function seal(purpose: string, value: object, seconds: number): string {
	const body = Buffer.from(JSON.stringify({ ...value, purpose, exp: Math.floor(Date.now() / 1000) + seconds })).toString("base64url");
	return `${body}.${mac(body)}`;
}

export function unseal<T>(purpose: string, sealed: string | undefined, allowExpired = false): T | null {
	const [body, signature] = (sealed || "").split(".");
	if (!body || !signature) return null;
	const expected = Buffer.from(mac(body));
	const given = Buffer.from(signature);
	if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
	const value = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
	if (value.purpose !== purpose || (!allowExpired && value.exp < Date.now() / 1000)) return null;
	return value as T;
}

export const readCookie = (header: string, name: string) =>
	header
		.split(";")
		.map((part) => part.trim())
		.find((part) => part.startsWith(`${name}=`))
		?.slice(name.length + 1);

export function startFlow() {
	const [state, nonce, verifier] = [0, 1, 2].map(() => randomBytes(32).toString("base64url"));
	const url = new URL(`${env.publicUrl}/oauth2/auth`);
	url.search = new URLSearchParams({
		client_id: env.oidcClientId,
		response_type: "code",
		scope: "openid",
		redirect_uri: panelPage("/auth/callback"),
		state,
		nonce,
		code_challenge: createHash("sha256").update(verifier).digest("base64url"),
		code_challenge_method: "S256",
	}).toString();
	return { url: url.toString(), flow: { state, nonce, verifier } };
}

export type Flow = ReturnType<typeof startFlow>["flow"];

/**
 * Trades the code for an ID token. The token comes straight from Hydra over the private network, not through the
 * browser, so its claims are checked and its signature is not (OpenID Connect Core 3.1.3.7).
 */
export async function finishFlow(code: string, flow: Flow): Promise<{ sub: string; idToken: string }> {
	const response = await fetch(`${env.hydraPublic}/oauth2/token`, {
		method: "POST",
		cache: "no-store",
		headers: {
			accept: "application/json",
			authorization: `Basic ${Buffer.from(`${encodeURIComponent(env.oidcClientId)}:${encodeURIComponent(env.oidcClientSecret)}`).toString("base64")}`,
			// Hydra refuses plain HTTP unless told the request was HTTPS at the edge
			"x-forwarded-proto": new URL(env.publicUrl).protocol.slice(0, -1),
		},
		body: new URLSearchParams({
			grant_type: "authorization_code",
			code,
			redirect_uri: panelPage("/auth/callback"),
			code_verifier: flow.verifier,
		}),
	});
	if (!response.ok) throw new Error(`Hydra answered ${response.status} to the code exchange`);
	const { id_token: idToken } = await response.json();
	const claims = JSON.parse(Buffer.from(String(idToken).split(".")[1], "base64url").toString("utf8"));
	const audience = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
	const issuerMatches = String(claims.iss).replace(/\/+$/, "") === env.publicUrl;
	if (!issuerMatches || !audience.includes(env.oidcClientId) || claims.nonce !== flow.nonce || !(claims.exp > Date.now() / 1000)) {
		throw new Error("The ID token does not fit this sign-in");
	}
	return { sub: String(claims.sub), idToken };
}
