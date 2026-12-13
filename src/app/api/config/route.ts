import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/** The browser always talks to the panel's own proxy. Upstream addresses stay on the server. */
export async function GET() {
	return NextResponse.json({ hydraEnabled: process.env.HYDRA_ENABLED !== "false" });
}
