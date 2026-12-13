import { type NextRequest, NextResponse } from "next/server";
import { ConfigError, loadForEditing, save } from "@/lib/server/ory-config";

export const dynamic = "force-dynamic";

export async function GET() {
	try {
		return NextResponse.json(loadForEditing());
	} catch (error) {
		console.error("[server-config]", error instanceof Error ? error.message : error);
		return NextResponse.json({ error: "The configuration files are not mounted or not readable." }, { status: 503 });
	}
}

export async function PUT(request: NextRequest) {
	try {
		const { service, config, smtp } = await request.json();
		if (service !== "kratos" && service !== "hydra") throw new ConfigError("Unknown service.");
		return NextResponse.json(await save(service, config, smtp));
	} catch (error) {
		if (error instanceof ConfigError) return NextResponse.json({ error: error.message }, { status: 400 });
		console.error("[server-config]", error instanceof Error ? error.message : error);
		return NextResponse.json({ error: "Saving failed. Nothing was changed." }, { status: 500 });
	}
}
