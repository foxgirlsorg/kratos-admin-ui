import {
	Apps,
	DashboardOutlined,
	DescriptionOutlined,
	LogoutOutlined,
	MailOutlined,
	BadgeOutlined,
	PaletteOutlined,
	TuneOutlined,
	PeopleOutlined,
	SecurityOutlined,
} from "@mui/icons-material";
import MuiBox from "@mui/material/Box";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Box, List, ListItemButton, ListItemIcon, ListItemText, Typography } from "@/components/ui";
import { UserRole, useLogout, useUser } from "@/features/auth";
import { useAuthStore } from "@/features/auth/hooks/useAuth";
import { withBase } from "@/lib/base-path";
import { useHydraEnabled } from "@/features/settings/hooks/useSettings";
import { UserAvatar } from "@/features/users/UserCell";

interface NavItem {
	title: string;
	path: string;
	icon: React.ReactNode;
	requiredRole?: UserRole;
	needsHydra?: boolean;
}

// Everyday things first; what is set up once and rarely touched sits under "Setup".
const mainNavItems: NavItem[] = [
	{ title: "Overview", path: "/dashboard", icon: <DashboardOutlined />, requiredRole: UserRole.VIEWER },
	{ title: "Users", path: "/users", icon: <PeopleOutlined />, requiredRole: UserRole.ADMIN },
	{ title: "Roles", path: "/roles", icon: <BadgeOutlined /> },
	{ title: "Services", path: "/clients", icon: <Apps />, needsHydra: true },
	{ title: "Sessions", path: "/sessions", icon: <SecurityOutlined />, requiredRole: UserRole.ADMIN },
];

const setupNavItems: NavItem[] = [
	{ title: "Appearance", path: "/appearance", icon: <PaletteOutlined /> },
	{ title: "Server settings", path: "/server", icon: <TuneOutlined /> },
	{ title: "User fields", path: "/schemas", icon: <DescriptionOutlined />, requiredRole: UserRole.VIEWER },
	{ title: "Email log", path: "/messages", icon: <MailOutlined />, requiredRole: UserRole.ADMIN },
];

export const sidebarWidth = 220;

export function Brand() {
	const name = useAuthStore((state) => state.brand);
	return (
		<Box sx={{ display: "flex", alignItems: "center", gap: 1.25 }}>
			<MuiBox component="img" src={withBase("/branding/logo-dark.png")} alt=""
				// No logo uploaded yet: show the name alone rather than a broken picture
				onError={(event: React.SyntheticEvent<HTMLImageElement>) => event.currentTarget.remove()}
				sx={{ width: 24, height: 24, objectFit: "contain" }}
			/>
			<Typography variant="heading" size="sm" sx={{ m: 0 }}>
				{name}
			</Typography>
		</Box>
	);
}

const rowSx = {
	minHeight: 34,
	py: 0.25,
	px: 1.5,
	borderRadius: "6px",
	color: "text.secondary",
	"& .MuiListItemIcon-root": { minWidth: 30, color: "inherit" },
	"& .MuiSvgIcon-root": { fontSize: 18 },
	"& .MuiListItemText-primary": { fontSize: "0.875rem" },
	"&:hover": { color: "text.primary", backgroundColor: "transparent" },
	"&.Mui-selected, &.Mui-selected:hover": { color: "text.primary", backgroundColor: "action.selected" },
};

export function Sidebar() {
	const pathname = usePathname();
	const logout = useLogout();
	const user = useUser();
	const hydraEnabled = useHydraEnabled();
	const [host, setHost] = useState("");

	useEffect(() => setHost(window.location.host), []);

	const isActive = (path: string) => pathname === path || pathname?.startsWith(`${path}/`);

	const hasRequiredRole = (requiredRole?: UserRole) => {
		if (!requiredRole) return true;
		if (!user) return false;

		// Admin can access everything
		if (user.role === UserRole.ADMIN) return true;

		// Viewer can only access viewer-level items
		return user.role === requiredRole;
	};

	const visible = (items: NavItem[]) => items.filter((item) => hasRequiredRole(item.requiredRole) && (!item.needsHydra || hydraEnabled));

	const row = (item: NavItem) => (
		<ListItemButton
			key={item.path}
			component={Link}
			href={item.path}
			selected={isActive(item.path)}
			aria-current={isActive(item.path) ? "page" : undefined}
			sx={rowSx}
		>
			<ListItemIcon>{item.icon}</ListItemIcon>
			<ListItemText primary={item.title} />
		</ListItemButton>
	);

	return (
		<Box sx={{ display: "flex", flexDirection: "column", height: "100%", p: 1.5 }}>
			<Box sx={{ px: 1.5, pt: 1, pb: 0.5 }}>
				<Brand />
				<Box sx={{ mt: 0.5, fontSize: "0.75rem", color: "text.disabled", overflowWrap: "anywhere" }}>{host}</Box>
			</Box>
			<List component="nav" aria-label="Main" sx={{ mt: 2, display: "flex", flexDirection: "column", gap: "2px", overflowY: "auto" }}>
				{visible(mainNavItems).map(row)}
				<Box sx={{ px: 1.5, pt: 2, pb: 0.5, fontSize: "0.75rem", color: "text.disabled" }}>Setup</Box>
				{visible(setupNavItems).map(row)}
			</List>
			<Box sx={{ flexGrow: 1 }} />
			<List sx={{ display: "flex", flexDirection: "column", gap: "2px" }}>
				{row({
					title: user?.displayName || "Profile",
					path: "/profile",
					icon: <UserAvatar name={user?.displayName || "?"} picture={user?.picture} size={22} />,
				})}
				<ListItemButton onClick={logout} sx={rowSx}>
					<ListItemIcon>
						<LogoutOutlined />
					</ListItemIcon>
					<ListItemText primary="Sign out" />
				</ListItemButton>
			</List>
		</Box>
	);
}

export default Sidebar;
