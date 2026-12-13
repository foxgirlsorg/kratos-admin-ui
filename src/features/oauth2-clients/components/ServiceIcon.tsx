"use client";

import { Upload } from "@mui/icons-material";
import { Alert, Avatar, Button, Stack } from "@mui/material";
import { useState } from "react";
import { call } from "@/features/roles/api";

export function ServiceIcon({ value, onChange }: { value?: string; onChange: (url: string) => void }) {
	const [error, setError] = useState("");

	const upload = (file?: File) => {
		if (!file) return;
		const form = new FormData();
		form.set("kind", "icon");
		form.set("file", file);
		call<{ url: string }>("/api/assets", "POST", form).then(
			({ url }) => {
				setError("");
				onChange(url);
			},
			(failure: Error) => setError(failure.message),
		);
	};

	return (
		<Stack direction="row" alignItems="center" gap={2} sx={{ mt: 1 }}>
			<Avatar variant="rounded" src={value || undefined} alt="Service icon" />
			<Button component="label" size="small" startIcon={<Upload />}>
				Upload icon
				<input hidden type="file" accept="image/png,image/jpeg,image/webp,image/x-icon" onChange={(e) => upload(e.target.files?.[0])} />
			</Button>
			{error && <Alert severity="error">{error}</Alert>}
		</Stack>
	);
}
