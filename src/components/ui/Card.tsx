import { Card as MuiCard, CardContent as MuiCardContent, type CardProps as MuiCardProps } from "@mui/material";
import React from "react";

export interface CardProps extends Omit<MuiCardProps, "variant"> {
	variant?: "bordered" | "outlined";
}

export const Card = React.forwardRef<HTMLDivElement, CardProps>(({ variant: _variant, ...props }, ref) => <MuiCard ref={ref} {...props} />);

Card.displayName = "Card";

// Export CardContent for convenience
export { MuiCardContent as CardContent };
