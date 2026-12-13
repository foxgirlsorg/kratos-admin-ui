import { createHash, randomBytes } from "node:crypto";
import { readdirSync } from "node:fs";
import { type NextRequest, NextResponse } from "next/server";
import { PICTURE_TRAITS } from "@/features/users/picture";
import { env } from "@/lib/server/env";
import { imageType } from "@/lib/server/images";
import { getIdentity, type Identity } from "@/lib/server/kratos";
import { dataPath, removeData, writeData } from "@/lib/server/store";

export const dynamic = "force-dynamic";

// A signed-in user's own picture. It lives under /branding/ because that is all the sign-in origin passes to the panel,
// so users never learn where the panel is. proxy.ts lets /branding/ through: every check is made here.
const MAX_BYTES = 2 * 1024 * 1024;

const refuse = (status: number, error: string) => NextResponse.json({ error }, { status });

/** The identity of whoever sent this, taken from their Kratos session and never from the request. */
async function signedIn(request: NextRequest): Promise<Identity | null> {
	// The cookie is SameSite=Lax and sibling subdomains count as the same site, so the origin has to match exactly.
	if (request.headers.get("origin") !== new URL(env.publicUrl).origin) return null;
	const cookie = request.headers.get("cookie");
	if (!cookie) return null;
	const response = await fetch(`${env.kratosPublic}/sessions/whoami`, { headers: { cookie }, cache: "no-store" });
	if (!response.ok) return null;
	const session = await response.json();
	if (!session.active) return null;
	const identity = await getIdentity(session.identity.id);
	return identity.state === "inactive" ? null : identity;
}

/** The trait this identity's schema keeps the picture in. */
async function pictureTrait(identity: Identity): Promise<string | undefined> {
	const response = await fetch(`${env.kratosPublic}/schemas/${encodeURIComponent(identity.schema_id)}`, { cache: "no-store" });
	if (!response.ok) return undefined;
	const traits = (await response.json()).properties?.traits?.properties || {};
	return PICTURE_TRAITS.find((name) => name in traits);
}

async function setTrait(identity: Identity, operation: { op: "add" | "remove"; path: string; value?: string }) {
	const response = await fetch(`${env.kratosAdmin}/admin/identities/${encodeURIComponent(identity.id)}`, {
		method: "PATCH",
		headers: { "content-type": "application/json" },
		body: JSON.stringify([operation]),
		cache: "no-store",
	});
	return response.ok;
}

// Files are named after their owner, so replacing a picture never removes anyone else's.
const ownerPrefix = (id: string) => `u-${createHash("sha256").update(id).digest("hex").slice(0, 24)}-`;

function removeOwnFiles(id: string, keep = "") {
	let files: string[] = [];
	try {
		files = readdirSync(dataPath("branding", "avatars"));
	} catch {
		return;
	}
	for (const file of files) if (file.startsWith(ownerPrefix(id)) && file !== keep) removeData(`branding/avatars/${file}`);
}

export async function POST(request: NextRequest) {
	const identity = await signedIn(request);
	if (!identity) return refuse(401, "Sign in again to change your picture.");
	if (Number(request.headers.get("content-length")) > MAX_BYTES + 4096) return refuse(413, "That picture is over 2 MB.");
	const file = (await request.formData()).get("file");
	if (!(file instanceof File) || file.size > MAX_BYTES) return refuse(400, "Send one picture up to 2 MB.");
	const data = Buffer.from(await file.arrayBuffer());
	const type = imageType(data);
	if (!type || type.ext === "ico") return refuse(400, "Only PNG, JPEG or WebP.");
	const trait = await pictureTrait(identity);
	if (!trait) return refuse(409, "Accounts here have no picture field.");

	const name = `${ownerPrefix(identity.id)}${randomBytes(8).toString("hex")}.${type.ext}`;
	writeData(`branding/avatars/${name}`, data);
	const url = `${env.publicUrl}/branding/avatars/${name}`;
	if (!(await setTrait(identity, { op: "add", path: `/traits/${trait}`, value: url }))) {
		removeData(`branding/avatars/${name}`);
		return refuse(502, "The picture could not be saved.");
	}
	removeOwnFiles(identity.id, name);
	return NextResponse.json({ url });
}

export async function DELETE(request: NextRequest) {
	const identity = await signedIn(request);
	if (!identity) return refuse(401, "Sign in again to change your picture.");
	const trait = await pictureTrait(identity);
	if (trait && identity.traits[trait] !== undefined && !(await setTrait(identity, { op: "remove", path: `/traits/${trait}` }))) {
		return refuse(502, "The picture could not be removed.");
	}
	removeOwnFiles(identity.id);
	return NextResponse.json({ url: "" });
}
