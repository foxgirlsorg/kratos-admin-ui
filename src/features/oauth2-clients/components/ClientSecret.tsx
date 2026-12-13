"use client";

import { ContentCopy, Refresh } from "@mui/icons-material";
import { Alert, Button, Dialog, DialogActions, DialogContent, DialogTitle, IconButton, Stack, TextField, Typography } from "@mui/material";
import { useState } from "react";
import { call } from "@/features/roles/api";

/** The secret half of a service's sign-in: it cannot be read back, only replaced. */
export function ClientSecret({ clientId }: { clientId: string }) {
	const [asking, setAsking] = useState(false);
	const [busy, setBusy] = useState(false);
	const [secret, setSecret] = useState("");
	const [error, setError] = useState("");

	const generate = () => {
		setBusy(true);
		call<{ secret: string }>("/api/client-secret", "POST", { id: clientId }).then(
			(result) => {
				setSecret(result.secret);
				setError("");
				setAsking(false);
				setBusy(false);
			},
			(failure: Error) => {
				setError(failure.message);
				setAsking(false);
				setBusy(false);
			},
		);
	};

	return (
		<Stack spacing={1.5} alignItems="flex-start">
			<Typography variant="body2" color="text.secondary">
				The current secret cannot be shown again. If it is lost, make a new one.
			</Typography>
			{error && <Alert severity="error">{error}</Alert>}
			{secret && (
				<>
					<Alert severity="warning">Copy it now and paste it into the service. It is shown only once.</Alert>
					<TextField
						fullWidth
						size="small"
						label="New client secret"
						value={secret}
						slotProps={{
							htmlInput: { readOnly: true, style: { fontFamily: "monospace" } },
							input: {
								endAdornment: (
									<IconButton size="small" aria-label="Copy secret" onClick={() => navigator.clipboard.writeText(secret)}>
										<ContentCopy fontSize="small" />
									</IconButton>
								),
							},
						}}
					/>
				</>
			)}
			<Button variant="outlined" size="small" startIcon={<Refresh />} onClick={() => setAsking(true)}>
				Generate new secret
			</Button>
			<Dialog open={asking} onClose={() => setAsking(false)} maxWidth="xs" fullWidth>
				<DialogTitle>Replace the secret?</DialogTitle>
				<DialogContent>
					<Typography variant="body2">
						The old secret stops working at once. People cannot sign in to this service until you paste the new one into it.
					</Typography>
				</DialogContent>
				<DialogActions>
					<Button onClick={() => setAsking(false)}>Cancel</Button>
					<Button variant="contained" color="error" disabled={busy} onClick={generate}>
						Replace secret
					</Button>
				</DialogActions>
			</Dialog>
		</Stack>
	);
}
