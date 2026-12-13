import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "@/styles/globals.css";
import { AppRouterCacheProvider } from "@mui/material-nextjs/v14-appRouter";
import Providers from "@/providers/Providers";
import { withBase } from "@/lib/base-path";
import { readTheme, textOn } from "@/lib/server/theme";
import ThemeRegistry from "@/providers/ThemeRegistry";

const inter = Inter({
	subsets: ["latin"],
	display: "swap",
});

// The name, accent and icon are set under Appearance, so they are read on each request.
export const dynamic = "force-dynamic";

export function generateMetadata(): Metadata {
	return {
		title: `${readTheme().name} admin`,
		description: "Accounts, sessions and services for the sign-in server",
		icons: { icon: withBase("/branding/favicon.ico") },
	};
}

export default function RootLayout({
	children,
}: Readonly<{
	children: React.ReactNode;
}>) {
	const { accent } = readTheme();

	return (
		<html lang="en" className={inter.className}>
			<body suppressHydrationWarning={true}>
				<AppRouterCacheProvider options={{ enableCssLayer: true }}>
					<ThemeRegistry accent={accent} onAccent={textOn(accent)}>
						<Providers>{children}</Providers>
					</ThemeRegistry>
				</AppRouterCacheProvider>
			</body>
		</html>
	);
}
