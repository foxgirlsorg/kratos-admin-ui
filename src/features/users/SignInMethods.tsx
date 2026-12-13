"use client";

import { DeleteOutline } from "@mui/icons-material";
import type { Identity } from "@ory/kratos-client";
import { Box, Card, CardContent, IconButton, Stack, Tooltip, Typography } from "@mui/material";
import { formatDate } from "@/lib/date-utils";
import { ProviderIcon, providerName } from "./ProviderIcon";

const METHODS: Record<string, string> = {
	password: "Password",
	passkey: "Passkey",
	webauthn: "Security key",
	totp: "Authenticator app",
	lookup_secret: "Backup codes",
	code: "One-time code by email",
};
const EXTERNAL = new Set(["oidc", "saml"]);
// Kratos has no way to remove these through its API
const KEPT = new Set(["password", "passkey", "code"]);

interface Row {
	key: string;
	title: string;
	detail: string;
	icon?: React.ReactNode;
	remove?: { type: string; identifier?: string };
}

function List({
	title,
	note,
	empty,
	rows,
	onRemove,
}: {
	title: string;
	note: string;
	empty: string;
	rows: Row[];
	onRemove: (credential: { type: string; identifier?: string }) => void;
}) {
	return (
		<Card variant="outlined" sx={{ height: "100%" }}>
			<CardContent>
				<Typography variant="h6">{title}</Typography>
				<Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
					{note}
				</Typography>
				{rows.length === 0 && (
					<Typography variant="body2" color="text.disabled">
						{empty}
					</Typography>
				)}
				<Stack divider={<Box sx={{ borderTop: 1, borderColor: "divider" }} />}>
					{rows.map((row) => (
						<Box key={row.key} sx={{ display: "flex", alignItems: "center", gap: 1.5, py: 1.25, minWidth: 0 }}>
							{row.icon}
							<Box sx={{ minWidth: 0, flex: 1 }}>
								<Typography variant="body2" sx={{ fontWeight: 500 }}>
									{row.title}
								</Typography>
								<Typography variant="caption" color="text.disabled" sx={{ display: "block", overflowWrap: "anywhere" }}>
									{row.detail}
								</Typography>
							</Box>
							{row.remove && (
								<Tooltip title={`Remove ${row.title}`}>
									<IconButton size="small" aria-label={`Remove ${row.title}`} onClick={() => row.remove && onRemove(row.remove)}>
										<DeleteOutline fontSize="small" />
									</IconButton>
								</Tooltip>
							)}
						</Box>
					))}
				</Stack>
			</CardContent>
		</Card>
	);
}

/** What the user signs in with here, kept apart from the outside accounts they have connected. */
export function SignInMethods({ identity, onRemove }: { identity: Identity; onRemove: (credential: { type: string; identifier?: string }) => void }) {
	const credentials = Object.entries(identity.credentials || {});
	const added = (date?: string) => (date ? `Added ${formatDate(date)}` : "");

	const methods: Row[] = credentials
		.filter(([type]) => !EXTERNAL.has(type) && METHODS[type])
		// Kratos lists these for every account, with or without a key registered
		.filter(([type, credential]) => !["webauthn", "passkey"].includes(type) || !!(credential.config as any)?.credentials?.length)
		.map(([type, credential]) => ({
			key: type,
			title: METHODS[type],
			detail: [
				type === "password" && credential.identifiers?.length ? `Signs in as ${credential.identifiers.join(" or ")}` : "",
				added(credential.created_at),
			]
				.filter(Boolean)
				.join(". "),
			remove: KEPT.has(type) ? undefined : { type },
		}));

	const accounts: Row[] = credentials
		.filter(([type]) => EXTERNAL.has(type))
		.flatMap(([type, credential]) =>
			(credential.identifiers || []).map((identifier) => {
				const [provider, ...subject] = identifier.split(":");
				return {
					key: identifier,
					title: providerName(provider),
					detail: [`Account ${subject.join(":")}`, added(credential.created_at)].filter(Boolean).join(". "),
					icon: <ProviderIcon id={provider} />,
					remove: { type, identifier },
				};
			}),
		);

	return (
		<Box sx={{ display: "grid", gap: 3, gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" } }}>
			<List
				title="Sign-in and security"
				note="How they prove who they are here."
				empty="No password or passkey set."
				rows={methods}
				onRemove={onRemove}
			/>
			<List
				title="Connected accounts"
				note="Outside accounts they can sign in with."
				empty="Nothing connected."
				rows={accounts}
				onRemove={onRemove}
			/>
		</Box>
	);
}
