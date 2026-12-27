import { type NextRequest, NextResponse } from "next/server";
import { ConfigError, listFiles, saveFile } from "@/lib/server/ory-config";

export const dynamic = "force-dynamic";

export async function GET() {
	return NextResponse.json({ files: listFiles() });
}

export async function PUT(request: NextRequest) {
	try {
		const { name, content } = await request.json();
		return NextResponse.json(await saveFile(String(name), String(content)));
	} catch (error) {
		if (error instanceof ConfigError) return NextResponse.json({ error: error.message }, { status: 400 });
		console.error("[server-config/files]", error instanceof Error ? error.message : error);
		return NextResponse.json({ error: "Saving failed." }, { status: 500 });
	}
}
