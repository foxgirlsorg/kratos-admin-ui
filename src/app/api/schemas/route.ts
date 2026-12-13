import { type NextRequest, NextResponse } from "next/server";
import { addUserType, ConfigError, removeUserType } from "@/lib/server/ory-config";

export const dynamic = "force-dynamic";

async function run(change: () => Promise<object>) {
	try {
		return NextResponse.json(await change());
	} catch (error) {
		if (error instanceof ConfigError) return NextResponse.json({ error: error.message }, { status: 400 });
		console.error("[schemas]", error instanceof Error ? error.message : error);
		return NextResponse.json({ error: "The configuration could not be changed." }, { status: 500 });
	}
}

export const POST = (request: NextRequest) => run(async () => addUserType(String((await request.json()).name || "")));

export const DELETE = (request: NextRequest) => run(() => removeUserType(request.nextUrl.searchParams.get("id") || ""));
