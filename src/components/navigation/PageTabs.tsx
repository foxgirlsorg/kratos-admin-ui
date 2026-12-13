"use client";

import Box from "@mui/material/Box";
import type React from "react";

export interface PageTabsProps {
	tabs: Array<{
		label: string;
		value: string;
		icon?: React.ReactNode;
		badge?: number | string;
	}>;
	value: string;
	onChange: (value: string) => void;
}

export function PageTabs({ tabs, value, onChange }: PageTabsProps) {
	return (
		<Box sx={{ display: "flex", gap: 3, px: 2, borderBottom: "1px solid", borderColor: "divider", overflowX: "auto" }}>
			{tabs.map((tab) => (
				<Box
					component="button"
					type="button"
					aria-pressed={value === tab.value}
					key={tab.value}
					onClick={() => onChange(tab.value)}
					sx={{
						display: "flex",
						alignItems: "center",
						gap: 1,
						py: 1.5,
						px: 0,
						background: "none",
						border: "none",
						borderBottom: "2px solid",
						borderColor: value === tab.value ? "text.primary" : "transparent",
						color: value === tab.value ? "text.primary" : "text.secondary",
						font: "inherit",
						fontSize: "0.875rem",
						fontWeight: 500,
						whiteSpace: "nowrap",
						cursor: "pointer",
					}}
				>
					{tab.icon}
					{tab.label}
					{tab.badge !== undefined && <Box sx={{ color: "text.disabled" }}>{tab.badge}</Box>}
				</Box>
			))}
		</Box>
	);
}

PageTabs.displayName = "PageTabs";
