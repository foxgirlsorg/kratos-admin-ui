import { Box, Skeleton, Typography } from "@mui/material";
import type React from "react";

export interface Stat {
	label: string;
	value: React.ReactNode;
	note?: React.ReactNode;
}

/** Headline figures in one card, split by hairlines. */
export function StatStrip({ items, loading = false }: { items: Stat[]; loading?: boolean }) {
	return (
		<Box
			sx={{
				display: "grid",
				gridTemplateColumns: { xs: "repeat(2, minmax(0, 1fr))", md: `repeat(${items.length}, minmax(0, 1fr))` },
				gap: "1px",
				bgcolor: "divider",
				border: "1px solid",
				borderColor: "divider",
				borderRadius: "10px",
				overflow: "hidden",
			}}
		>
			{items.map((item) => (
				<Box key={item.label} sx={{ bgcolor: "background.paper", px: 2.5, py: 2, minWidth: 0 }}>
					<Typography sx={{ fontSize: "0.8125rem", color: "text.secondary" }}>{item.label}</Typography>
					<Typography sx={{ fontSize: "1.5rem", lineHeight: 1.4 }}>{loading ? <Skeleton width={48} /> : item.value}</Typography>
					{item.note && <Typography sx={{ fontSize: "0.75rem", color: "text.disabled" }}>{item.note}</Typography>}
				</Box>
			))}
		</Box>
	);
}
