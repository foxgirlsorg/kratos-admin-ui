/** Identifies an upload by its bytes. SVG is left out on purpose: it can carry scripts. */
export function imageType(data: Buffer): { mime: string; ext: string } | null {
	if (data.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return { mime: "image/png", ext: "png" };
	if (data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff) return { mime: "image/jpeg", ext: "jpg" };
	if (data.toString("latin1", 0, 4) === "RIFF" && data.toString("latin1", 8, 12) === "WEBP") return { mime: "image/webp", ext: "webp" };
	if (data.subarray(0, 4).equals(Buffer.from([0, 0, 1, 0]))) return { mime: "image/x-icon", ext: "ico" };
	return null;
}
