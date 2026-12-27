import { listIdentities, removeTraits } from "./kratos";
import { writeData } from "./store";

type Json = any;

/** JSON pointers of the values a schema has no room for. Kratos refuses every change to an account that holds one. */
function extras(value: Json, definition: Json, path = "/traits"): [string, Json][] {
	if (!value || typeof value !== "object" || Array.isArray(value) || !definition) return [];
	return Object.entries(value).flatMap(([key, item]) => {
		const pointer = `${path}/${key.replace(/~/g, "~0").replace(/\//g, "~1")}`;
		if (definition.properties?.[key]) return extras(item, definition.properties[key], pointer);
		const closed = definition.additionalProperties === false && !definition.patternProperties;
		return closed ? [[pointer, item] as [string, Json]] : [];
	});
}

export interface SchemaFix {
	/** How many accounts had values removed. */
	fixed: number;
	/** Accounts Kratos would not let us change, with its reason. */
	failed: string[];
}

/** Brings the accounts of these types in line with a changed schema. The removed values are written to the backups first. */
export async function fixIdentities(types: string[], schema: Json): Promise<SchemaFix> {
	const traits = schema?.properties?.traits;
	const stale = (await listIdentities())
		.filter((identity) => types.includes(identity.schema_id))
		.map((identity) => ({ id: identity.id, removed: extras(identity.traits, traits) }))
		.filter((entry) => entry.removed.length);
	const result: SchemaFix = { fixed: 0, failed: [] };
	if (!stale.length) return result;

	const copy = stale.map(({ id, removed }) => ({ id, removed: Object.fromEntries(removed) }));
	writeData(`backups/${new Date().toISOString().replace(/[:.]/g, "-")}-removed-traits.json`, JSON.stringify(copy, null, 2));

	for (const { id, removed } of stale) {
		try {
			await removeTraits(
				id,
				removed.map(([pointer]) => pointer),
			);
			result.fixed++;
		} catch (error) {
			result.failed.push(`${id}: ${(error as Error).message}`);
		}
	}
	return result;
}
