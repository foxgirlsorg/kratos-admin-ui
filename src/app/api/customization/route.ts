import { type NextRequest, NextResponse } from "next/server";
import { writeJson } from "@/lib/server/store";
import { cleanTheme, readTheme } from "@/lib/server/theme";

export const dynamic = "force-dynamic";

export async function GET() {
	return NextResponse.json(readTheme());
}

export async function PUT(request: NextRequest) {
	const theme = cleanTheme(await request.json());
	writeJson("theme.json", theme);
	return NextResponse.json(theme);
}
