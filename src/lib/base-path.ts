/** Prefix the panel is mounted under, fixed at build time. `fetch` does not add it on its own. */
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || "";

export const withBase = (path: string) => `${BASE_PATH}${path}`;
