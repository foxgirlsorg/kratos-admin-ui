import { type NextRequest, NextResponse } from "next/server";
import { env } from "@/lib/server/env";
import {
	cookieOptions,
	FLOW_COOKIE,
	type Flow,
	finishFlow,
	oidcEnabled,
	panelPage,
	SESSION_COOKIE,
	SESSION_SECONDS,
	seal,
	startFlow,
	unseal,
} from "@/lib/server/oidc";

export const dynamic = "force-dynamic";

const FLOW_SECONDS = 10 * 60;

function login() {
	const { url, flow } = startFlow();
	const response = NextResponse.redirect(url);
	response.cookies.set(FLOW_COOKIE, seal("flow", flow, FLOW_SECONDS), cookieOptions(FLOW_SECONDS));
	return response;
}

async function callback(request: NextRequest) {
	const flow = unseal<Flow>("flow", request.cookies.get(FLOW_COOKIE)?.value);
	const query = request.nextUrl.searchParams;
	const code = query.get("code");
	// Without the matching cookie this browser did not start the sign-in.
	if (!flow || !code || query.get("state") !== flow.state) {
		return new NextResponse(`Sign-in did not complete. Start again at ${panelPage("/")}`, { status: 400 });
	}
	const session = await finishFlow(code, flow);
	const response = NextResponse.redirect(panelPage("/dashboard"));
	response.cookies.set(SESSION_COOKIE, seal("session", session, SESSION_SECONDS), cookieOptions(SESSION_SECONDS));
	response.cookies.set(FLOW_COOKIE, "", cookieOptions(0));
	return response;
}

/** Ends the panel's session, then the SSO one through Hydra. */
function logout(request: NextRequest) {
	const session = unseal<{ idToken: string }>("session", request.cookies.get(SESSION_COOKIE)?.value, true);
	const url = new URL(`${env.publicUrl}/oauth2/sessions/logout`);
	if (session) {
		url.searchParams.set("id_token_hint", session.idToken);
		url.searchParams.set("post_logout_redirect_uri", panelPage("/"));
	}
	const response = NextResponse.redirect(url);
	response.cookies.set(SESSION_COOKIE, "", cookieOptions(0));
	return response;
}

export async function GET(request: NextRequest, context: { params: Promise<{ action: string }> }) {
	const { action } = await context.params;
	if (!oidcEnabled()) return new NextResponse(null, { status: 404 });
	if (action === "login") return login();
	if (action === "logout") return logout(request);
	if (action !== "callback") return new NextResponse(null, { status: 404 });
	try {
		return await callback(request);
	} catch (error) {
		console.error("[auth]", error instanceof Error ? error.message : error);
		return new NextResponse("Sign-in failed. Try again.", { status: 502 });
	}
}
