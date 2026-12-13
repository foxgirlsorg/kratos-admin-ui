import { Avatar } from "@mui/material";
import { withBase } from "@/lib/base-path";

export const providerName = (id: string) =>
	({ github: "GitHub", google: "Google", discord: "Discord", telegram: "Telegram" })[id] || id.charAt(0).toUpperCase() + id.slice(1);

/** The icon uploaded for a sign-in provider under Appearance, or its first letter. */
export function ProviderIcon({ id, size = 32, version }: { id: string; size?: number; version?: number }) {
	return (
		<Avatar
			variant="rounded"
			src={withBase(`/branding/providers/${id}${version ? `?v=${version}` : ""}`)}
			alt=""
			sx={{ width: size, height: size, fontSize: size * 0.45 }}
		>
			{id.charAt(0).toUpperCase()}
		</Avatar>
	);
}
