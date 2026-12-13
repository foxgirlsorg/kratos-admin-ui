import { type NextRequest, NextResponse } from "next/server";
import { env } from "@/lib/server/env";
import { isLastAdmin, listIdentities, rolesOf, setRoles } from "@/lib/server/kratos";
import { readJson, writeJson } from "@/lib/server/store";

export const dynamic = "force-dynamic";

type Role = { name: string; description: string };

// Kratos has no role catalogue of its own: the panel keeps descriptions, and roles in use always appear.
const catalog = () => readJson<Role[]>("roles.json", []);
const NAME = /^[\w.:-]{1,64}$/;
const bad = (message: string, status = 400) => NextResponse.json({ error: message }, { status });

export async function GET() {
	const identities = (await listIdentities()).map((identity) => ({
		id: identity.id,
		label: String(identity.traits.username || identity.traits.email || identity.id),
		email: String(identity.traits.email || ""),
		active: identity.state !== "inactive",
		roles: rolesOf(identity),
	}));
	const roles = new Map(catalog().map((role) => [role.name, role.description]));
	for (const name of [env.adminRole, ...identities.flatMap((identity) => identity.roles)]) {
		if (!roles.has(name)) roles.set(name, "");
	}
	return NextResponse.json({
		adminRole: env.adminRole,
		roles: [...roles].map(([name, description]) => ({ name, description })).sort((a, b) => a.name.localeCompare(b.name)),
		identities,
	});
}

/** Add a role or change its description. */
export async function POST(request: NextRequest) {
	const { name, description = "" } = await request.json();
	if (!NAME.test(name || "")) return bad("Role names use letters, digits and . _ : - only.");
	writeJson("roles.json", [...catalog().filter((role) => role.name !== name), { name, description: String(description).slice(0, 200) }]);
	return NextResponse.json({ ok: true });
}

/** Replace one identity's roles. */
export async function PUT(request: NextRequest) {
	const { id, roles } = await request.json();
	if (typeof id !== "string" || !Array.isArray(roles) || !roles.every((role) => NAME.test(role))) return bad("Invalid roles.");
	if (!roles.includes(env.adminRole) && (await isLastAdmin(id))) {
		return bad(`Refused: the last account with ${env.adminRole} must keep it.`, 409);
	}
	await setRoles(id, [...new Set<string>(roles)]);
	return NextResponse.json({ ok: true });
}

/** Delete a role and take it away from everyone. */
export async function DELETE(request: NextRequest) {
	const name = request.nextUrl.searchParams.get("name") || "";
	if (name === env.adminRole) return bad("The panel's own role cannot be deleted.", 409);
	for (const identity of await listIdentities()) {
		const roles = rolesOf(identity);
		if (roles.includes(name)) await setRoles(identity.id, roles.filter((role) => role !== name));
	}
	writeJson("roles.json", catalog().filter((role) => role.name !== name));
	return NextResponse.json({ ok: true });
}
