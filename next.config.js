const basePath = process.env.BASE_PATH || "";

/** @type {import('next').NextConfig} */
const nextConfig = {
	reactStrictMode: true,
	output: "standalone",
	basePath,
	// Pictures and links that point elsewhere must not tell that site where the panel is.
	headers: async () => [{ source: "/:path*", headers: [{ key: "Referrer-Policy", value: "same-origin" }] }],
	redirects: async () => [{ source: "/identities/:path*", destination: "/users/:path*", permanent: false }],
	env: { NEXT_PUBLIC_BASE_PATH: basePath },
	experimental: {
		optimizePackageImports: ["@mui/material", "@mui/icons-material", "@mui/x-data-grid", "@mui/x-charts"],
	},
};

module.exports = nextConfig;
