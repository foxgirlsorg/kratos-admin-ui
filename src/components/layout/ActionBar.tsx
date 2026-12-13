"use client";

import { Box, CircularProgress, Button as MuiButton } from "@mui/material";
import type React from "react";

export interface ActionBarProps {
	primaryAction?: {
		label: string;
		onClick: () => void;
		icon?: React.ReactNode;
		loading?: boolean;
		disabled?: boolean;
	};
	secondaryActions?: Array<{
		label: string;
		onClick: () => void;
		icon?: React.ReactNode;
		variant?: "outlined" | "text";
		disabled?: boolean;
	}>;
	align?: "left" | "right" | "center" | "space-between";
	spacing?: number;
}

export function ActionBar({ primaryAction, secondaryActions = [], align = "right", spacing = 2 }: ActionBarProps) {
	const alignmentStyles = {
		left: "flex-start",
		right: "flex-end",
		center: "center",
		"space-between": "space-between",
	};

	return (
		<Box
			sx={{
				display: "flex",
				gap: spacing,
				justifyContent: alignmentStyles[align],
				alignItems: "center",
				flexWrap: "wrap",
			}}
		>
			{secondaryActions.map((action, index) => (
				<MuiButton
					key={index}
					onClick={action.onClick}
					disabled={action.disabled}
					variant={action.variant || "outlined"}
					color="secondary"
					startIcon={action.icon}
				>
					{action.label}
				</MuiButton>
			))}

			{primaryAction && (
				<MuiButton
					onClick={primaryAction.onClick}
					disabled={primaryAction.disabled || primaryAction.loading}
					startIcon={primaryAction.loading ? <CircularProgress size={16} color="inherit" /> : primaryAction.icon}
					variant="contained"
				>
					{primaryAction.label}
				</MuiButton>
			)}
		</Box>
	);
}

ActionBar.displayName = "ActionBar";
