const basePath = process.env.BASE_PATH || "";

/** @type {import('next').NextConfig} */
const nextConfig = {
	reactStrictMode: true,
	output: "standalone",
	basePath,
	redirects: async () => [{ source: "/identities/:path*", destination: "/users/:path*", permanent: false }],
	env: { NEXT_PUBLIC_BASE_PATH: basePath },
	experimental: {
		optimizePackageImports: ["@mui/material", "@mui/icons-material", "@mui/x-data-grid", "@mui/x-charts"],
	},
};

module.exports = nextConfig;
