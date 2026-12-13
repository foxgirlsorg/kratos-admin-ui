import { Paper, type PaperProps, Typography } from "@mui/material";
import type React from "react";

interface ChartCardProps extends Omit<PaperProps, "title"> {
	title: string;
	height?: number;
}

export const ChartCard: React.FC<ChartCardProps> = ({ title, height = 300, children, sx = {}, ...props }) => {
	return (
		<Paper
			elevation={0}
			sx={{
				p: 3,
				height,
				border: "1px solid",
				borderColor: "divider",
				...sx,
			}}
			{...props}
		>
			<Typography
				variant="h6"
				gutterBottom
				sx={{
					fontWeight: 600,
					color: "text.primary",
					mb: 2,
				}}
			>
				{title}
			</Typography>
			{children}
		</Paper>
	);
};

export default ChartCard;
