"use client";

import { Button as MuiButton } from "@mui/material";
import type React from "react";
import { Box, Typography } from "@/components/ui";

export interface EmptyStateProps {
	icon?: React.ElementType;
	title: string;
	description?: string;
	action?: {
		label: string;
		onClick: () => void;
		icon?: React.ReactNode;
	};
	illustration?: React.ReactNode;
}

export function EmptyState({ icon: Icon, title, description, action, illustration }: EmptyStateProps) {
	return (
		<Box
			sx={{
				display: "flex",
				flexDirection: "column",
				alignItems: "center",
				justifyContent: "center",
				py: 5,
				px: 3,
				textAlign: "center",
			}}
		>
			{illustration ? <Box sx={{ mb: 2 }}>{illustration}</Box> : Icon && <Icon sx={{ mb: 1.5, fontSize: 24, color: "text.secondary" }} />}

			<Typography
				variant="h6"
				sx={{
					mb: 1,
					fontWeight: 600,
					color: "text.primary",
				}}
			>
				{title}
			</Typography>

			{description && (
				<Typography
					variant="body"
					color="text.secondary"
					sx={{
						mb: 3,
						maxWidth: 400,
					}}
				>
					{description}
				</Typography>
			)}

			{action && (
				<MuiButton onClick={action.onClick} startIcon={action.icon} variant="outlined" color="secondary">
					{action.label}
				</MuiButton>
			)}
		</Box>
	);
}

EmptyState.displayName = "EmptyState";
