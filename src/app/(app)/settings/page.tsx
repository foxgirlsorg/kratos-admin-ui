"use client";

import { Settings as SettingsIcon } from "@mui/icons-material";
import { PageHeader, ProtectedPage } from "@/components/layout";
import { Container } from "@/components/ui";
import { useTheme } from "@/providers/ThemeProvider";
import { AppearanceSection } from "./components/AppearanceSection";

export default function SettingsPage() {
	const { theme, toggleTheme } = useTheme();
	return (
		<ProtectedPage>
			<PageHeader title="Preferences" subtitle="How this panel looks on your device" icon={<SettingsIcon sx={{ fontSize: 32, color: "white" }} />} />
			<Container maxWidth="lg">
				<AppearanceSection currentTheme={theme} onThemeChange={toggleTheme} />
			</Container>
		</ProtectedPage>
	);
}
