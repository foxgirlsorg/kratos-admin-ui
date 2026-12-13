import { type NextRequest, NextResponse } from "next/server";
import { nameOf, pictureOf } from "@/features/users/picture";
import { env } from "@/lib/server/env";
import { oidcEnabled } from "@/lib/server/oidc";
import { readTheme } from "@/lib/server/theme";
import { checkAccess } from "@/lib/server/session";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
	const gate = await checkAccess(request.headers.get("cookie") || "");
	if (gate.status !== "ok") return NextResponse.json({ error: "Sign in first." }, { status: 401 });
	const { traits } = gate.identity;
	return NextResponse.json({
		id: gate.identity.id,
		username: nameOf(traits),
		picture: pictureOf(traits),
		email: traits.email || "",
		displayName: traits.name || nameOf(traits),
		publicUrl: env.publicUrl,
		brand: readTheme().name,
		signOutPath: oidcEnabled() ? "/auth/logout" : "",
	});
}
