import { env } from "./env";
import { readJson, writeJson } from "./store";

type PanelSettings = { adminRole?: string };

/** The role that opens the panel: chosen in the panel, otherwise ADMIN_ROLE. */
export const adminRole = () => readJson<PanelSettings>("panel.json", {}).adminRole || env.adminRole;

export const setAdminRole = (name: string) => writeJson("panel.json", { adminRole: name });
