export type SaveResult = { fixed?: number; failed?: string[] };

export function savedMessage({ fixed = 0, failed = [] }: SaveResult) {
	const parts = ["Saved. The previous version is in the panel's backups."];
	if (fixed) parts.push(`Removed values the schema no longer allows from ${fixed} account(s); a copy is in the backups.`);
	if (failed.length) parts.push(`Accounts could not be updated: ${failed.join("; ")}`);
	return { severity: failed.length ? ("error" as const) : ("success" as const), text: parts.join(" ") };
}
