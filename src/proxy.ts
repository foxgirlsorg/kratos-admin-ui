import { type NextRequest, NextResponse } from "next/server";
import { adminRole } from "@/lib/server/admin-role";
import { env } from "@/lib/server/env";
import { isLastAdmin, rolesOf } from "@/lib/server/kratos";
import { oidcEnabled, panelPage } from "@/lib/server/oidc";
import { checkAccess } from "@/lib/server/session";

// Upstream addresses come from the environment only. Nothing sent by the browser can change them.
const UPSTREAMS = [
	{ prefix: "/api/kratos-admin/", target: () => env.kratosAdmin, forwardCookie: false },
	{ prefix: "/api/kratos/", target: () => env.kratosPublic, forwardCookie: true },
	{ prefix: "/api/hydra-admin/", target: () => env.hydraAdmin, forwardCookie: false },
	{ prefix: "/api/hydra/", target: () => env.hydraPublic, forwardCookie: false },
];

// The login page loads these, and signing in passes through /auth, before anyone is signed in.
const isPublic = (path: string) => path.startsWith("/branding/") || path.startsWith("/auth/") || /^\/favicon[\w-]*\.(ico|png|svg)$/.test(path);

const refuse = (status: number, message: string) => NextResponse.json({ error: { code: status, message } }, { status });

const LOCKOUT = "Refused: this is the last account that can open the panel.";

/** Returns a reason when a write to Kratos would leave nobody able to open the panel. */
async function locksEveryoneOut(method: string, path: string, body: string): Promise<boolean> {
	const match = /^\/admin\/identities\/([^/]+)(\/credentials\/([^/]+))?\/?$/.exec(path);
	if (!match) return false;
	const [, id, credentials, type] = match;
	if (credentials) return method === "DELETE" && (type === "password" || type === "oidc") && (await isLastAdmin(id));
	if (method === "DELETE") return isLastAdmin(id);
	if (method === "PUT") {
		const next = JSON.parse(body || "{}");
		const keeps = next.state !== "inactive" && rolesOf(next).includes(adminRole());
		return !keeps && (await isLastAdmin(id));
	}
	if (method === "PATCH") {
		const ops: { path?: string }[] = JSON.parse(body || "[]");
		const touches = !Array.isArray(ops) || ops.some((op) => !op.path || /^\/(metadata_admin|state)(\/|$)/.test(op.path));
		return touches && (await isLastAdmin(id));
	}
	return false;
}

/** Hydra replaces the whole client on PUT, so keep the fields the form does not know about. */
async function prepareClient(method: string, path: string, body: string): Promise<string> {
	if (method === "POST" && /^\/admin\/clients\/?$/.test(path)) {
		return JSON.stringify({ skip_consent: true, ...JSON.parse(body) });
	}
	const match = /^\/admin\/clients\/([^/]+)\/?$/.exec(path);
	if (method !== "PUT" || !match) return body;
	const current = await fetch(`${env.hydraAdmin}/admin/clients/${match[1]}`, { cache: "no-store" });
	if (!current.ok) return body;
	const { client_secret: _secret, ...existing } = await current.json();
	return JSON.stringify({ ...existing, ...JSON.parse(body) });
}

async function forward(request: NextRequest, upstream: (typeof UPSTREAMS)[number]): Promise<NextResponse> {
	const path = request.nextUrl.pathname.slice(upstream.prefix.length - 1);
	const headers = new Headers();
	for (const name of ["accept", "content-type", ...(upstream.forwardCookie && !oidcEnabled() ? ["cookie"] : [])]) {
		const value = request.headers.get(name);
		if (value) headers.set(name, value);
	}

	let body: string | undefined;
	if (request.method !== "GET" && request.method !== "HEAD") {
		body = await request.text();
		if (upstream.prefix === "/api/kratos-admin/" && (await locksEveryoneOut(request.method, path, body))) {
			return refuse(409, LOCKOUT);
		}
		// Changing or deleting the panel's own client would lock every administrator out.
		if (upstream.prefix === "/api/hydra-admin/" && oidcEnabled() && path.split("/")[3] === env.oidcClientId) {
			return refuse(409, "Refused: the panel signs in with this client.");
		}
		if (upstream.prefix === "/api/hydra-admin/") body = await prepareClient(request.method, path, body);
	}

	const response = await fetch(`${upstream.target()}${path}${request.nextUrl.search}`, {
		method: request.method,
		headers,
		body: body || undefined,
		cache: "no-store",
		redirect: "manual",
	});

	// Only these survive: copying Hydra's Location header makes Next fail on 201 responses.
	const out = new Headers({ "cache-control": "no-store" });
	for (const name of ["content-type", "link", "x-total-count"]) {
		const value = response.headers.get(name);
		if (value) out.set(name, value);
	}
	return new NextResponse(response.status === 204 ? null : await response.arrayBuffer(), { status: response.status, headers: out });
}

export async function proxy(request: NextRequest) {
	const { pathname } = request.nextUrl;
	if (isPublic(pathname)) return NextResponse.next();

	const isApi = pathname.startsWith("/api/");
	try {
		const gate = await checkAccess(request.headers.get("cookie") || "");
		if (gate.status === "forbidden") {
			const way = oidcEnabled() ? ` Sign out at ${panelPage("/auth/logout")} to use another account.` : "";
			return refuse(403, `This panel needs the ${adminRole()} role.${way}`);
		}
		if (gate.status !== "ok") {
			if (isApi) return refuse(401, "Sign in first.");
			if (oidcEnabled()) return NextResponse.redirect(panelPage("/auth/login"));
			const login = new URL(`${env.publicUrl}/self-service/login/browser`);
			login.searchParams.set("return_to", `${env.publicUrl}${env.basePath}/dashboard`);
			if (gate.status === "second-factor") login.searchParams.set("aal", "aal2");
			return NextResponse.redirect(login);
		}

		// The session cookie is SameSite=Lax, and sibling subdomains count as the same site.
		if (!["GET", "HEAD"].includes(request.method) && request.headers.get("sec-fetch-site") !== "same-origin") {
			return refuse(403, "Cross-site request refused.");
		}

		const upstream = UPSTREAMS.find((entry) => pathname.startsWith(entry.prefix));
		return upstream ? await forward(request, upstream) : NextResponse.next();
	} catch (error) {
		console.error("[proxy]", pathname, error instanceof Error ? error.message : error);
		return refuse(502, "The identity service could not be reached.");
	}
}

export const config = {
	matcher: ["/", "/((?!_next/static|_next/image).*)"],
};
