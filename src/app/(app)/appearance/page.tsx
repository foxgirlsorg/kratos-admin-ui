"use client";

import { Alert, Box, Button, Card, CardContent, Container, Slider, Stack, TextField, Typography } from "@mui/material";
import { useEffect, useState } from "react";
import { PageHeader, ProtectedPage } from "@/components/layout";
import { call } from "@/features/roles/api";
import { useAuthStore } from "@/features/auth/hooks/useAuth";
import { ProviderIconsCard } from "@/features/users/ProviderIconsCard";
import type { Theme } from "@/lib/server/theme";

const COLORS = [
	["accent", "Accent: buttons, links, highlights"],
	["canvas", "Page background"],
	["card", "Card"],
	["text", "Text"],
] as const;

type Appearance = Theme & { stylesheet: string; defaultStylesheet: string };

const UPLOADS = [
	["logo", "Logo and tab icon"],
	["background", "Background picture"],
	["favicon", "Other tab icon"],
] as const;

export default function AppearancePage() {
	const [theme, setTheme] = useState<Appearance | null>(null);
	const [message, setMessage] = useState<{ severity: "success" | "error"; text: string } | null>(null);
	const publicUrl = useAuthStore((state) => state.publicUrl);

	const fail = (error: Error) => setMessage({ severity: "error", text: error.message });
	useEffect(() => {
		call<Appearance>("/api/customization").then(setTheme, (error) => setMessage({ severity: "error", text: error.message }));
	}, []);

	const set = <K extends keyof Appearance>(key: K, value: Appearance[K]) => setTheme((current) => current && { ...current, [key]: value });
	const save = () =>
		call<Appearance>("/api/customization", "PUT", theme).then((saved) => {
			setTheme(saved);
			setMessage({ severity: "success", text: "Saved. Pages pick it up within a minute." });
		}, fail);
	const upload = (kind: string, file?: File) => {
		if (!file) return;
		const form = new FormData();
		form.set("kind", kind);
		form.set("file", file);
		call("/api/assets", "POST", form).then(() => setMessage({ severity: "success", text: "Uploaded." }), fail);
	};

	return (
		<ProtectedPage>
			<PageHeader title="Appearance" subtitle="How the sign-in and account pages look to your users" />
			<Container maxWidth="md" disableGutters sx={{ ml: 0 }}>
				<Stack spacing={3}>
					{message && <Alert severity={message.severity}>{message.text}</Alert>}
					{theme && (
						<Card elevation={0} sx={{ border: 1, borderColor: "divider" }}>
							<CardContent>
								<Stack spacing={3}>
									<TextField
										label="Name"
										helperText="Shown in this panel's header and browser tab"
										value={theme.name}
										onChange={(e) => set("name", e.target.value)}
									/>
									<TextField
										label="Card heading"
										helperText="Leave empty to keep each page's own heading"
										value={theme.heading}
										onChange={(e) => set("heading", e.target.value)}
									/>
									<Stack direction="row" flexWrap="wrap" gap={3}>
										{COLORS.map(([key, label]) => (
											<Box component="label" key={key} sx={{ display: "flex", alignItems: "center", gap: 1 }}>
												<input type="color" value={theme[key]} onChange={(e) => set(key, e.target.value)} />
												<Typography variant="body2">{label}</Typography>
											</Box>
										))}
									</Stack>
									<Box>
										<Typography variant="body2">Darkening over the background picture</Typography>
										<Slider min={0} max={1} step={0.02} value={theme.overlay} onChange={(_, v) => set("overlay", v as number)} />
									</Box>
									<TextField
										label="Custom CSS"
										multiline
										minRows={6}
										value={theme.customCss}
										onChange={(e) => set("customCss", e.target.value)}
										slotProps={{ htmlInput: { style: { fontFamily: "monospace" } } }}
									/>
									<Box>
										<TextField
											label="Stylesheet"
											helperText="The pages' whole look. The colours above and the custom CSS apply on top of it."
											fullWidth
											multiline
											minRows={8}
											maxRows={20}
											value={theme.stylesheet}
											onChange={(e) => set("stylesheet", e.target.value)}
											slotProps={{ htmlInput: { style: { fontFamily: "monospace", fontSize: 13 } } }}
										/>
										<Button
											sx={{ mt: 1 }}
											color="secondary"
											disabled={theme.stylesheet === theme.defaultStylesheet}
											onClick={() => set("stylesheet", theme.defaultStylesheet)}
										>
											Restore default stylesheet
										</Button>
									</Box>
									<Stack direction="row" spacing={2}>
										<Button variant="contained" onClick={save}>
											Save
										</Button>
										<Button href={`${publicUrl}/self-service/login/browser?refresh=true`} target="_blank" rel="noreferrer">
											Open sign-in page
										</Button>
									</Stack>
								</Stack>
							</CardContent>
						</Card>
					)}
					<Card elevation={0} sx={{ border: 1, borderColor: "divider" }}>
						<CardContent>
							<Stack direction="row" flexWrap="wrap" gap={2}>
								{UPLOADS.map(([kind, label]) => (
									<Button key={kind} component="label" variant="outlined">
										{label}
										<input
											hidden
											type="file"
											accept="image/png,image/jpeg,image/webp,image/x-icon"
											onChange={(e) => upload(kind, e.target.files?.[0])}
										/>
									</Button>
								))}
							</Stack>
						</CardContent>
					</Card>
					<ProviderIconsCard />
				</Stack>
			</Container>
		</ProtectedPage>
	);
}
