"use client";

import { PageHeader, ProtectedPage } from "@/components/layout";
import { Box, Button, Card } from "@/components/ui";
import { useUser } from "@/features/auth/hooks/useAuth";

export default function ProfilePage() {
	const user = useUser();

	if (!user) {
		return null; // Protected by AdminLayout
	}

	const rows = [
		["Name", user.displayName],
		["E-mail", user.email],
		["Username", user.username],
		["Role", user.role],
	];

	return (
		<ProtectedPage>
			<PageHeader
				title="Your account"
				actions={
					// The sign-in server's own page, outside the panel's base path.
					<Button variant="outlined" href="/self-service/settings/browser">
						Change name or password
					</Button>
				}
			/>
			<Card sx={{ maxWidth: 640, border: "1px solid", borderColor: "divider" }}>
				{rows.map(([label, value]) => (
					<Box
						key={label}
						sx={{ display: "flex", gap: 2, px: 2.5, py: 1.5, fontSize: "0.875rem", "& + &": { borderTop: "1px solid", borderColor: "divider" } }}
					>
						<Box sx={{ width: 120, flexShrink: 0, color: "text.secondary" }}>{label}</Box>
						<Box sx={{ overflowWrap: "anywhere" }}>{value}</Box>
					</Box>
				))}
			</Card>
		</ProtectedPage>
	);
}
