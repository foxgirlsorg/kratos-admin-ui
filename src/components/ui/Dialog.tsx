import { Close } from "@mui/icons-material";
import {
	Box,
	IconButton,
	Dialog as MuiDialog,
	DialogActions as MuiDialogActions,
	DialogContent as MuiDialogContent,
	type DialogProps as MuiDialogProps,
	DialogTitle as MuiDialogTitle,
	Typography,
} from "@mui/material";
import { styled } from "@mui/material/styles";
import React from "react";

export interface DialogProps extends Omit<MuiDialogProps, "title"> {
	variant?: "default" | "form" | "confirm" | "detail";
	onClose?: () => void;
	title?: React.ReactNode;
	actions?: React.ReactNode;
}

const StyledDialogTitle = styled(MuiDialogTitle)(({ theme }) => ({
	display: "flex",
	alignItems: "center",
	justifyContent: "space-between",
	padding: theme.spacing(2, 3),
	borderBottom: `1px solid ${theme.palette.divider}`,
}));

const StyledDialogContent = styled(MuiDialogContent)(({ theme }) => ({
	padding: theme.spacing(3),
}));

const StyledDialogActions = styled(MuiDialogActions)(({ theme }) => ({
	padding: theme.spacing(2, 3),
	borderTop: `1px solid ${theme.palette.divider}`,
	gap: theme.spacing(1),
}));

export const Dialog = React.forwardRef<HTMLDivElement, DialogProps>(({ variant = "default", title, onClose, actions, children, ...props }, ref) => {
	return (
		<MuiDialog ref={ref} onClose={onClose} {...props}>
			{title && (
				<StyledDialogTitle>
					{typeof title === "string" ? (
						<Typography variant="h6" component="span" fontWeight={600}>
							{title}
						</Typography>
					) : (
						<Box component="span">{title}</Box>
					)}
					{onClose && (
						<IconButton onClick={onClose} size="small">
							<Close />
						</IconButton>
					)}
				</StyledDialogTitle>
			)}
			{children}
			{actions && <StyledDialogActions>{actions}</StyledDialogActions>}
		</MuiDialog>
	);
});

Dialog.displayName = "Dialog";

// Export sub-components with custom styling
export const DialogTitle = StyledDialogTitle;
export const DialogContent = StyledDialogContent;
export const DialogActions = StyledDialogActions;
