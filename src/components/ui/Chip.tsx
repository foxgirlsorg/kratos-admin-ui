import { Chip as MuiChip, type ChipProps as MuiChipProps } from "@mui/material";
import { styled } from "@mui/material/styles";
import React from "react";

type CustomChipVariant = "status" | "role" | "tag";

export interface ChipProps extends Omit<MuiChipProps, "variant"> {
	variant?: MuiChipProps["variant"] | CustomChipVariant;
	status?: "active" | "inactive" | "pending" | "error";
}

interface StyledChipProps extends Omit<MuiChipProps, "variant"> {
	$variant?: "status" | "role" | "tag";
	$status?: "active" | "inactive" | "pending" | "error";
}

const StyledChip = styled(MuiChip, {
	shouldForwardProp: (prop) => !["$variant", "$status"].includes(prop as string),
})<StyledChipProps>(({ theme, $variant = "tag", $status }) => {
	const baseStyles = {
		fontWeight: 500,
		borderRadius: "4px",
	};

	if ($variant === "status") {
		const statusColors = {
			active: { bg: "#14271c", color: "#3fc07a" },
			inactive: { bg: "#222222", color: "#b4b4b4" },
			pending: { bg: "#2b2414", color: "#e5a93b" },
			error: { bg: "#2c1a20", color: "#e5566f" },
		};
		const colors = statusColors[$status || "active"];
		return {
			...baseStyles,
			backgroundColor: colors.bg,
			color: colors.color,
			border: "none",
		};
	}

	if ($variant === "role") {
		return { ...baseStyles, backgroundColor: theme.palette.action.selected, color: theme.palette.text.primary, border: "none" };
	}

	// tag variant (default)
	return {
		...baseStyles,
		backgroundColor: "transparent",
		color: theme.palette.text.primary,
		border: `1px solid ${theme.palette.divider}`,
	};
});

const customChipVariants: CustomChipVariant[] = ["status", "role", "tag"];

export const Chip = React.forwardRef<HTMLDivElement, ChipProps>(({ variant = "tag", status, ...props }, ref) => {
	const isCustomVariant = customChipVariants.includes(variant as CustomChipVariant);

	if (isCustomVariant) {
		return <StyledChip ref={ref} $variant={variant as CustomChipVariant} $status={status} size="small" {...props} />;
	}

	// Use MUI variant directly
	return <MuiChip ref={ref} variant={variant as MuiChipProps["variant"]} size="small" {...props} />;
});

Chip.displayName = "Chip";
