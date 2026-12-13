"use client";

import { Alert, Card, CardContent, Chip, Stack, Typography } from "@mui/material";
import { useRoleChange, useRoles } from "./api";

export function IdentityRoles({ identityId, onSaved }: { identityId: string; onSaved?: () => void }) {
	const { data, error } = useRoles();
	const change = useRoleChange();
	const identity = data?.identities.find((entry) => entry.id === identityId);
	if (error) return <Alert severity="error">{error.message}</Alert>;
	if (!data || !identity) return null;

	const toggle = (role: string) => {
		const roles = identity.roles.includes(role) ? identity.roles.filter((name) => name !== role) : [...identity.roles, role];
		change.mutate({ method: "PUT", body: { id: identityId, roles } }, { onSuccess: onSaved });
	};

	return (
		<Card elevation={0} sx={{ border: 1, borderColor: "divider" }}>
			<CardContent>
				<Typography variant="h6" gutterBottom>
					Roles
				</Typography>
				<Stack direction="row" flexWrap="wrap" gap={1}>
					{data.roles.map((role) => (
						<Chip
							key={role.name}
							label={role.name}
							color={identity.roles.includes(role.name) ? "primary" : "default"}
							variant={identity.roles.includes(role.name) ? "filled" : "outlined"}
							disabled={change.isPending}
							onClick={() => toggle(role.name)}
						/>
					))}
				</Stack>
				{change.error && (
					<Alert severity="error" sx={{ mt: 2 }}>
						{change.error.message}
					</Alert>
				)}
			</CardContent>
		</Card>
	);
}
