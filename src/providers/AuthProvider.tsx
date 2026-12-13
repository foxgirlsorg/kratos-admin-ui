"use client";

import { Box, CircularProgress, Typography } from "@mui/material";
import { type ReactNode, useEffect } from "react";
import { useAuthStore, useIsAuthLoading, useUser } from "@/features/auth/hooks/useAuth";

export function AuthProvider({ children }: { children: ReactNode }) {
	const load = useAuthStore((state) => state.load);
	const isLoading = useIsAuthLoading();
	const user = useUser();

	useEffect(() => {
		load();
	}, [load]);

	if (isLoading || !user) {
		return (
			<Box sx={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: "100vh" }}>
				{isLoading ? <CircularProgress /> : <Typography>Your session ended. Reload the page to sign in again.</Typography>}
			</Box>
		);
	}

	return <>{children}</>;
}
