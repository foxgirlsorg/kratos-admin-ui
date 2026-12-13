import { Tooltip as MuiTooltip, type TooltipProps as MuiTooltipProps } from "@mui/material";
import React from "react";

export interface TooltipProps extends Omit<MuiTooltipProps, "enterDelay" | "title"> {
	variant?: "default" | "info" | "help";
	delay?: "short" | "medium" | "long";
	content?: string;
	title?: string;
}

const delays = { short: 200, medium: 500, long: 800 };

export const Tooltip = React.forwardRef<HTMLDivElement, TooltipProps>(({ variant: _variant, delay = "medium", content, children, ...props }, ref) => (
	<MuiTooltip ref={ref} enterDelay={delays[delay]} arrow {...props} title={content || props.title || ""}>
		{children}
	</MuiTooltip>
));

Tooltip.displayName = "Tooltip";
