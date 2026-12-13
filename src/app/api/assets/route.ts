import { createHash } from "node:crypto";
import { type NextRequest, NextResponse } from "next/server";
import { env } from "@/lib/server/env";
import { imageType } from "@/lib/server/images";
import { writeData } from "@/lib/server/store";

export const dynamic = "force-dynamic";

// Fixed names, because the stylesheet refers to them.
const SLOTS: Record<string, string> = { logo: "logo-dark.png", background: "background.webp", favicon: "favicon.ico" };
const MAX_BYTES = 5 * 1024 * 1024;

export async function POST(request: NextRequest) {
	const form = await request.formData();
	const file = form.get("file");
	const kind = String(form.get("kind") || "");
	if (!(file instanceof File) || file.size > MAX_BYTES) return NextResponse.json({ error: "Send one image up to 5 MB." }, { status: 400 });
	const data = Buffer.from(await file.arrayBuffer());
	const type = imageType(data);
	if (!type) return NextResponse.json({ error: "Only PNG, JPEG, WebP or ICO." }, { status: 400 });

	let name = SLOTS[kind];
	if (kind === "avatar") name = `avatars/${createHash("sha256").update(data).digest("hex").slice(0, 24)}.${type.ext}`;
	if (kind === "icon") name = `icons/${createHash("sha256").update(data).digest("hex").slice(0, 24)}.${type.ext}`;
	if (!name) return NextResponse.json({ error: "Unknown kind." }, { status: 400 });
	writeData(`branding/${name}`, data);
	// The logo is the tab icon too, until another icon is uploaded after it.
	if (kind === "logo") writeData(`branding/${SLOTS.favicon}`, data);
	return NextResponse.json({ url: `${env.publicUrl}/branding/${name}` });
}
