import { Button as MuiButton, type ButtonProps as MuiButtonProps } from "@mui/material";
import React from "react";

export interface ButtonProps extends Omit<MuiButtonProps, "variant"> {
	variant?: "primary" | "secondary" | "outlined" | "text" | "danger";
}

const looks = {
	primary: { variant: "contained" },
	secondary: { variant: "outlined", color: "secondary" },
	outlined: { variant: "outlined", color: "secondary" },
	text: { variant: "text", color: "secondary" },
	danger: { variant: "outlined", color: "error" },
} as const;

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(({ variant = "primary", ...props }, ref) => (
	<MuiButton ref={ref} {...looks[variant]} {...props} />
));

Button.displayName = "Button";
