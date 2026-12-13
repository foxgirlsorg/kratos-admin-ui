"use client";

import Link from "next/link";
import React from "react";
import { Box, type BoxProps, Typography } from "@/components/ui";

export interface PageHeaderProps extends Omit<BoxProps, "title" | "ref"> {
	title: string | React.ReactNode;
	subtitle?: string | React.ReactNode;
	actions?: React.ReactNode;
	breadcrumbs?: Array<{ label: string; href?: string }>;
}

export const PageHeader = React.forwardRef<HTMLDivElement, PageHeaderProps>(({ title, subtitle, actions, breadcrumbs, sx, ...rest }, ref) => (
	<Box ref={ref} {...rest} sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 2, mb: 3, ...sx }}>
		<Box sx={{ minWidth: 0 }}>
			{breadcrumbs && breadcrumbs.length > 0 && (
				<Box sx={{ mb: 0.5, display: "flex", gap: 1, fontSize: "0.8125rem", color: "text.secondary", "& a": { color: "inherit" } }}>
					{breadcrumbs.map((crumb, index) => (
						<React.Fragment key={crumb.label}>
							{crumb.href ? <Link href={crumb.href}>{crumb.label}</Link> : <span>{crumb.label}</span>}
							{index < breadcrumbs.length - 1 && <span>/</span>}
						</React.Fragment>
					))}
				</Box>
			)}
			{typeof title === "string" ? (
				<Typography variant="h5" component="h1">
					{title}
				</Typography>
			) : (
				title
			)}
			{subtitle && <Box sx={{ mt: 0.5, color: "text.secondary", fontSize: "0.875rem" }}>{subtitle}</Box>}
		</Box>
		{actions && <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>{actions}</Box>}
	</Box>
));

PageHeader.displayName = "PageHeader";
