"use client";

import { Avatar, Box } from "@mui/material";
import { useRoles } from "@/features/roles/api";

export function UserAvatar({ name, picture, size = 32 }: { name: string; picture?: string; size?: number }) {
	return (
		<Avatar src={picture || undefined} alt="" sx={{ width: size, height: size, fontSize: size * 0.45 }}>
			{name.charAt(0).toUpperCase()}
		</Avatar>
	);
}

/** A person in a list: picture, username and a second line. */
export function UserCell({ name, detail, picture }: { name: string; detail?: string; picture?: string }) {
	return (
		<Box sx={{ display: "flex", alignItems: "center", gap: 1.5, minWidth: 0 }}>
			<UserAvatar name={name} picture={picture} />
			<Box sx={{ minWidth: 0, lineHeight: 1.35 }}>
				<Box sx={{ fontWeight: 500, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{name}</Box>
				{detail && detail !== name && (
					<Box sx={{ fontSize: "0.75rem", color: "text.disabled", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{detail}</Box>
				)}
			</Box>
		</Box>
	);
}

/** For lists that only carry an identity id. */
export function UserById({ id }: { id: string }) {
	const person = useRoles().data?.identities.find((entry) => entry.id === id);
	return <UserCell name={person?.label || `${id.slice(0, 8)}...`} detail={person?.email} picture={person?.picture} />;
}
