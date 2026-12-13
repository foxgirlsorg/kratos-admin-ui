export const env = {
	kratosPublic: process.env.KRATOS_PUBLIC_URL || "http://localhost:4433",
	kratosAdmin: process.env.KRATOS_ADMIN_URL || "http://localhost:4434",
	hydraPublic: process.env.HYDRA_PUBLIC_URL || "http://localhost:4444",
	hydraAdmin: process.env.HYDRA_ADMIN_URL || "http://localhost:4445",
	/** Public origin of the identity server, e.g. https://auth.example.com */
	publicUrl: (process.env.PUBLIC_URL || "http://localhost:4433").replace(/\/+$/, ""),
	/** Only identities with this value in metadata_admin.roles may use the panel. */
	adminRole: process.env.ADMIN_ROLE || "Admin",
	dataDir: process.env.DATA_DIR || "./data",
	oryConfigDir: process.env.ORY_CONFIG_DIR || "./ory-config",
	basePath: process.env.NEXT_PUBLIC_BASE_PATH || "",
};
