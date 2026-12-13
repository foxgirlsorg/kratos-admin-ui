import { readFileSync } from "node:fs";
import { type NextRequest, NextResponse } from "next/server";
import { imageType } from "@/lib/server/images";
import { dataPath } from "@/lib/server/store";
import { readTheme, renderTheme } from "@/lib/server/theme";

export const dynamic = "force-dynamic";

// Public: the sign-in pages load these. Only the names listed here can be read.
const ALLOWED = /^(logo-dark\.png|background\.webp|favicon\.ico|(avatars|icons)\/[\w-]+\.(png|jpg|webp|ico)|providers\/[\w-]+)$/;

export async function GET(_request: NextRequest, context: { params: Promise<{ path: string[] }> }) {
	const name = (await context.params).path.join("/");
	const headers = { "cache-control": "public, max-age=60", "x-content-type-options": "nosniff" };
	if (name === "theme.css") {
		// private, so a proxy or CDN in front does not hold on to the old look after a save
		return new NextResponse(renderTheme(readTheme()), {
			headers: { ...headers, "cache-control": "private, no-cache", "content-type": "text/css; charset=utf-8" },
		});
	}
	if (!ALLOWED.test(name)) return new NextResponse(null, { status: 404 });
	try {
		const data = readFileSync(dataPath("branding", name));
		// A CDN would otherwise keep an old tab icon for hours after a new upload.
		const cache = name === "favicon.ico" || name.startsWith("providers/") ? { "cache-control": "private, no-cache" } : {};
		return new NextResponse(new Uint8Array(data), {
			headers: { ...headers, ...cache, "content-type": imageType(data)?.mime || "application/octet-stream" },
		});
	} catch {
		return new NextResponse(null, { status: 404 });
	}
}
