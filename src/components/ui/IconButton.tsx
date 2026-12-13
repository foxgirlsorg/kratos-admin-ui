import { IconButton as MuiIconButton, type IconButtonProps as MuiIconButtonProps } from "@mui/material";
import React from "react";

export interface IconButtonProps extends Omit<MuiIconButtonProps, "variant" | "component"> {
	variant?: "action" | "default";
	component?: React.ElementType;
	href?: string;
}

export const IconButton = React.forwardRef<HTMLButtonElement, IconButtonProps>(({ variant: _variant, children, ...props }, ref) => {
	return (
		<MuiIconButton ref={ref} {...props}>
			{children}
		</MuiIconButton>
	);
});

IconButton.displayName = "IconButton";
