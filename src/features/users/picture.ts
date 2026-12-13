/** Schemas name the profile picture differently; these are the usual trait names. */
export const PICTURE_TRAITS = ["picture", "avatar", "avatar_url"];

export const pictureOf = (traits: unknown): string => {
	const values = (traits || {}) as Record<string, unknown>;
	const found = PICTURE_TRAITS.map((name) => values[name]).find((value) => typeof value === "string" && value);
	return (found as string) || "";
};

/** What to call someone: whatever their profile has, never the database id if anything else exists. */
export const nameOf = (traits: unknown): string => {
	const values = (traits || {}) as Record<string, unknown>;
	const name = values.username || values.name || values.email || values.phone;
	return typeof name === "string" ? name : "";
};
