export const env = {
	kratosPublic: process.env.KRATOS_PUBLIC_URL || "http://localhost:4433",
	kratosAdmin: process.env.KRATOS_ADMIN_URL || "http://localhost:4434",
	hydraPublic: process.env.HYDRA_PUBLIC_URL || "http://localhost:4444",
	hydraAdmin: process.env.HYDRA_ADMIN_URL || "http://localhost:4445",
	/** Public origin of the identity server, e.g. https://auth.example.com */
	publicUrl: (process.env.PUBLIC_URL || "http://localhost:4433").replace(/\/+$/, ""),
	/** Origin browsers open the panel on, when it is not the identity server's own. */
	panelUrl: (process.env.PANEL_URL || process.env.PUBLIC_URL || "http://localhost:4433").replace(/\/+$/, ""),
	/** An OAuth2 client of Hydra for the panel. Set both to sign in through Hydra instead of the Kratos cookie. */
	oidcClientId: process.env.OIDC_CLIENT_ID || "",
	oidcClientSecret: process.env.OIDC_CLIENT_SECRET || "",
	/** Only identities with this value in metadata_admin.roles may use the panel. */
	adminRole: process.env.ADMIN_ROLE || "Admin",
	dataDir: process.env.DATA_DIR || "./data",
	oryConfigDir: process.env.ORY_CONFIG_DIR || "./ory-config",
	basePath: process.env.NEXT_PUBLIC_BASE_PATH || "",
};
