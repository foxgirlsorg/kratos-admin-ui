import { type NextRequest, NextResponse } from "next/server";
import { DEFAULT_STYLESHEET } from "@/lib/server/sign-in-style";
import { writeJson } from "@/lib/server/store";
import { cleanTheme, readStylesheet, readTheme, writeStylesheet } from "@/lib/server/theme";

export const dynamic = "force-dynamic";

const current = () => ({ ...readTheme(), stylesheet: readStylesheet(), defaultStylesheet: DEFAULT_STYLESHEET });

export async function GET() {
	return NextResponse.json(current());
}

export async function PUT(request: NextRequest) {
	const body = await request.json();
	writeJson("theme.json", cleanTheme(body));
	if (typeof body.stylesheet === "string") writeStylesheet(body.stylesheet);
	return NextResponse.json(current());
}
