import { type NextRequest, NextResponse } from "next/server";
import { adminRole, setAdminRole } from "@/lib/server/admin-role";
import { nameOf, pictureOf } from "@/features/users/picture";
import { isLastAdmin, listIdentities, rolesOf, setRoles } from "@/lib/server/kratos";
import { checkAccess } from "@/lib/server/session";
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
		label: nameOf(identity.traits) || identity.id,
		picture: pictureOf(identity.traits),
		email: String(identity.traits.email || ""),
		active: identity.state !== "inactive",
		roles: rolesOf(identity),
	}));
	const roles = new Map(catalog().map((role) => [role.name, role.description]));
	for (const name of [adminRole(), ...identities.flatMap((identity) => identity.roles)]) {
		if (!roles.has(name)) roles.set(name, "");
	}
	return NextResponse.json({
		adminRole: adminRole(),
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
	if (!roles.includes(adminRole()) && (await isLastAdmin(id))) {
		return bad(`Refused: the last account with ${adminRole()} must keep it.`, 409);
	}
	try {
		await setRoles(id, [...new Set<string>(roles)]);
	} catch (error) {
		return bad(`Kratos refused the change: ${(error as Error).message}`);
	}
	return NextResponse.json({ ok: true });
}

/** Delete a role and take it away from everyone. */
export async function DELETE(request: NextRequest) {
	const name = request.nextUrl.searchParams.get("name") || "";
	if (name === adminRole()) return bad("The panel's own role cannot be deleted.", 409);
	for (const identity of await listIdentities()) {
		const roles = rolesOf(identity);
		if (!roles.includes(name)) continue;
		try {
			await setRoles(
				identity.id,
				roles.filter((role) => role !== name),
			);
		} catch (error) {
			return bad(`Kratos refused to change ${nameOf(identity.traits) || identity.id}: ${(error as Error).message}`);
		}
	}
	writeJson(
		"roles.json",
		catalog().filter((role) => role.name !== name),
	);
	return NextResponse.json({ ok: true });
}

/** Choose which role opens the panel. The person choosing must already hold it, so nobody locks themselves out. */
export async function PATCH(request: NextRequest) {
	const { adminRole: name } = await request.json();
	if (!NAME.test(name || "")) return bad("Invalid role name.");
	const gate = await checkAccess(request.headers.get("cookie") || "");
	if (gate.status !== "ok" || !rolesOf(gate.identity).includes(name)) {
		return bad(`Give yourself ${name} first, then select it.`, 409);
	}
	setAdminRole(name);
	return NextResponse.json({ ok: true });
}
