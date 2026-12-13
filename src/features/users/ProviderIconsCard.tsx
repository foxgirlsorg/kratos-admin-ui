"use client";

import { Box, Button, Card, CardContent, Stack, Typography } from "@mui/material";
import { useEffect, useState } from "react";
import { call } from "@/features/roles/api";
import { ProviderIcon, providerName } from "./ProviderIcon";

/** Icons for the "Sign in with ..." providers Kratos is configured with. */
export function ProviderIconsCard() {
	const [providers, setProviders] = useState<string[]>([]);
	const [version, setVersion] = useState(1);
	const [error, setError] = useState("");

	useEffect(() => {
		call<{ kratos?: any }>("/api/server-config").then(
			(config) => setProviders((config.kratos?.selfservice?.methods?.oidc?.config?.providers || []).map((entry: { id: string }) => entry.id)),
			() => setProviders([]),
		);
	}, []);

	const done = () => {
		setError("");
		setVersion(Date.now());
	};
	const upload = (id: string, file?: File) => {
		if (!file) return;
		const form = new FormData();
		form.set("kind", "provider");
		form.set("id", id);
		form.set("file", file);
		call("/api/assets", "POST", form).then(done, (failure: Error) => setError(failure.message));
	};

	if (providers.length === 0) return null;
	return (
		<Card variant="outlined">
			<CardContent>
				<Typography variant="h6">Sign-in provider icons</Typography>
				<Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
					Used on the sign-in and account pages and here in the panel. PNG, JPEG, WebP or ICO.
				</Typography>
				{error && <Box sx={{ color: "error.main", mb: 1 }}>{error}</Box>}
				<Stack spacing={1.5}>
					{providers.map((id) => (
						<Box key={id} sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
							<ProviderIcon id={id} version={version} />
							<Box sx={{ flex: 1 }}>{providerName(id)}</Box>
							<Button component="label" size="small" variant="outlined">
								Upload
								<input hidden type="file" accept="image/png,image/jpeg,image/webp,image/x-icon" onChange={(e) => upload(id, e.target.files?.[0])} />
							</Button>
							<Button
								size="small"
								color="secondary"
								onClick={() =>
									call(`/api/assets?provider=${encodeURIComponent(id)}`, "DELETE").then(done, (failure: Error) => setError(failure.message))
								}
							>
								Reset
							</Button>
						</Box>
					))}
				</Stack>
			</CardContent>
		</Card>
	);
}
