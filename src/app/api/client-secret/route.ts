import { randomBytes } from "node:crypto";
import { type NextRequest, NextResponse } from "next/server";
import { env } from "@/lib/server/env";
import { oidcEnabled } from "@/lib/server/oidc";

export const dynamic = "force-dynamic";

const refuse = (status: number, message: string) => NextResponse.json({ error: message }, { status });

/** Gives a service a new secret. It is returned once; Hydra only keeps a hash. */
export async function POST(request: NextRequest) {
	const { id } = await request.json();
	if (typeof id !== "string" || !id) return refuse(400, "Which service?");
	if (oidcEnabled() && id === env.oidcClientId) return refuse(409, "Refused: the panel signs in with this client.");

	const secret = randomBytes(32).toString("base64url");
	const response = await fetch(`${env.hydraAdmin}/admin/clients/${encodeURIComponent(id)}`, {
		method: "PATCH",
		cache: "no-store",
		headers: { "content-type": "application/json", accept: "application/json" },
		body: JSON.stringify([{ op: "replace", path: "/client_secret", value: secret }]),
	});
	if (!response.ok) return refuse(502, `Hydra answered ${response.status}.`);
	return NextResponse.json({ secret }, { headers: { "cache-control": "no-store" } });
}
