import {
	Divider,
	ListItemIcon,
	ListItemText,
	Menu as MuiMenu,
	MenuItem as MuiMenuItem,
	type MenuItemProps as MuiMenuItemProps,
	type MenuProps as MuiMenuProps,
} from "@mui/material";
import React from "react";

export interface MenuProps extends Omit<MuiMenuProps, "variant"> {
	variant?: "dropdown" | "context" | "user";
	muiVariant?: MuiMenuProps["variant"];
}

export interface MenuItemProps extends Omit<MuiMenuItemProps, "component"> {
	icon?: React.ReactNode;
	divider?: boolean;
	component?: React.ElementType;
	href?: string;
}

export const Menu = React.forwardRef<HTMLDivElement, MenuProps>(({ variant = "dropdown", muiVariant, children, ...props }, ref) => {
	return (
		<MuiMenu ref={ref} variant={muiVariant} {...props}>
			{children}
		</MuiMenu>
	);
});

Menu.displayName = "Menu";

export const MenuItem = React.forwardRef<HTMLLIElement, MenuItemProps>(({ icon, children, divider = false, ...props }, ref) => {
	return (
		<>
			<MuiMenuItem ref={ref} {...props}>
				{icon && <ListItemIcon sx={{ minWidth: 36 }}>{icon}</ListItemIcon>}
				{typeof children === "string" ? <ListItemText primary={children} /> : children}
			</MuiMenuItem>
			{divider && <Divider sx={{ my: 1 }} />}
		</>
	);
});

MenuItem.displayName = "MenuItem";
