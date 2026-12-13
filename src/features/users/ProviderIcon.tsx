import { Avatar, SvgIcon } from "@mui/material";
import { withBase } from "@/lib/base-path";
import { BRAND_ICONS } from "./brand-icons";

export const providerName = (id: string) =>
	({ github: "GitHub", google: "Google", discord: "Discord", telegram: "Telegram" })[id] || id.charAt(0).toUpperCase() + id.slice(1);

/** The icon uploaded for a sign-in provider under Appearance, else its own mark, else its first letter. */
export function ProviderIcon({ id, size = 32, version }: { id: string; size?: number; version?: number }) {
	const brand = BRAND_ICONS[id];
	return (
		<Avatar
			variant="rounded"
			src={withBase(`/branding/providers/${id}${version ? `?v=${version}` : ""}`)}
			alt=""
			sx={{ width: size, height: size, fontSize: size * 0.45, bgcolor: "action.selected", color: "text.primary" }}
		>
			{brand ? (
				<SvgIcon viewBox={brand[0]} sx={{ fontSize: size * 0.6 }}>
					<path d={brand[1]} />
				</SvgIcon>
			) : (
				id.charAt(0).toUpperCase()
			)}
		</Avatar>
	);
}
