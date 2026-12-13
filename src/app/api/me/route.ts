import { type NextRequest, NextResponse } from "next/server";
import { env } from "@/lib/server/env";
import { oidcEnabled } from "@/lib/server/oidc";
import { checkAccess } from "@/lib/server/session";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
	const gate = await checkAccess(request.headers.get("cookie") || "");
	if (gate.status !== "ok") return NextResponse.json({ error: "Sign in first." }, { status: 401 });
	const { traits } = gate.identity;
	return NextResponse.json({
		id: gate.identity.id,
		username: traits.username || traits.email,
		email: traits.email || "",
		displayName: traits.name || traits.username || traits.email,
		publicUrl: env.publicUrl,
		signOutPath: oidcEnabled() ? "/auth/logout" : "",
	});
}
