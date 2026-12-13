import { Menu as MenuIcon } from "@mui/icons-material";
import { usePathname } from "next/navigation";
import type React from "react";
import { type ReactNode, useEffect, useState } from "react";
import { Brand, Sidebar, sidebarWidth } from "@/components/navigation/Sidebar";
import { Box, Drawer, IconButton } from "@/components/ui";
import { ProtectedRoute } from "@/features/auth/components/ProtectedRoute";

interface AdminLayoutProps {
	children: ReactNode;
}

export const AdminLayout: React.FC<AdminLayoutProps> = ({ children }) => {
	const [open, setOpen] = useState(false);
	const pathname = usePathname();

	// biome-ignore lint/correctness/useExhaustiveDependencies: the phone menu closes on every navigation
	useEffect(() => setOpen(false), [pathname]);

	return (
		<ProtectedRoute>
			<Box sx={{ display: "flex", flexDirection: { xs: "column", md: "row" }, minHeight: "100vh" }}>
				<Box
					component="aside"
					sx={{
						display: { xs: "none", md: "block" },
						width: sidebarWidth,
						flexShrink: 0,
						borderRight: "1px solid",
						borderColor: "divider",
						position: "sticky",
						top: 0,
						height: "100vh",
					}}
				>
					<Sidebar />
				</Box>
				<Box
					component="header"
					sx={{
						display: { xs: "flex", md: "none" },
						alignItems: "center",
						gap: 1,
						px: 1,
						height: 56,
						borderBottom: "1px solid",
						borderColor: "divider",
					}}
				>
					<IconButton aria-label="Open menu" onClick={() => setOpen(true)}>
						<MenuIcon />
					</IconButton>
					<Brand />
				</Box>
				<Drawer open={open} onClose={() => setOpen(false)} sx={{ display: { md: "none" }, "& .MuiDrawer-paper": { width: sidebarWidth } }}>
					<Sidebar />
				</Drawer>
				<Box component="main" sx={{ flexGrow: 1, minWidth: 0, p: { xs: 2, md: 4 }, maxWidth: 1280 }}>
					{children}
				</Box>
			</Box>
		</ProtectedRoute>
	);
};

export default AdminLayout;
