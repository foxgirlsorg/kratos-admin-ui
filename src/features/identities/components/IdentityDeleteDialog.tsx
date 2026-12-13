import type { Identity } from "@ory/kratos-client";
import type React from "react";
import { ActionBar } from "@/components/layout";
import { Alert, Box, FormDialog, Typography } from "@/components/ui";
import { nameOf, pictureOf } from "@/features/users/picture";
import { UserCell } from "@/features/users/UserCell";
import { uiLogger } from "@/lib/logger";
import { useDeleteIdentity } from "../hooks/useIdentities";

interface IdentityDeleteDialogProps {
	open: boolean;
	onClose: () => void;
	identity: Identity | null;
	onSuccess?: () => void;
}

export const IdentityDeleteDialog: React.FC<IdentityDeleteDialogProps> = ({ open, onClose, identity, onSuccess }) => {
	const deleteIdentityMutation = useDeleteIdentity();

	const handleDelete = async () => {
		if (!identity) return;

		try {
			await deleteIdentityMutation.mutateAsync(identity.id);
			onSuccess?.();
			onClose();
		} catch (error) {
			uiLogger.logError(error, "Failed to delete identity");
		}
	};

	if (!identity) return null;

	const traits = identity.traits as any;
	return (
		<FormDialog open={open} onClose={onClose} title="Delete user" titleColor="error.main" disableBackdropClick={deleteIdentityMutation.isPending}>
			<Box sx={{ mb: 3 }}>
				<Typography variant="body" gutterBottom>
					Are you sure you want to delete this user? This action cannot be undone.
				</Typography>
			</Box>

			<Box sx={{ p: 2, bgcolor: "action.hover", borderRadius: 1, mb: 2 }}>
				<UserCell name={nameOf(traits) || "Unknown user"} detail={traits?.email} picture={pictureOf(traits)} />
			</Box>

			<Alert variant="inline" severity="warning" sx={{ mt: 2 }}>
				<Typography variant="body">
					<strong>Warning:</strong> Deleting this user will:
				</Typography>
				<Box component="ul" sx={{ mt: 1, mb: 0, pl: 2 }}>
					<li>Permanently remove their profile and data</li>
					<li>Revoke all active sessions</li>
					<li>Remove all verifiable addresses</li>
					<li>Delete all recovery addresses</li>
				</Box>
			</Alert>

			{deleteIdentityMutation.isError && (
				<Alert variant="inline" severity="error" sx={{ mt: 2 }}>
					Failed to delete identity: {(deleteIdentityMutation.error as any)?.message || "Unknown error"}
				</Alert>
			)}

			<Box sx={{ mt: 3 }}>
				<ActionBar
					align="right"
					primaryAction={{
						label: deleteIdentityMutation.isPending ? "Deleting..." : "Delete user",
						onClick: handleDelete,
						disabled: deleteIdentityMutation.isPending,
					}}
					secondaryActions={[
						{
							label: "Cancel",
							onClick: onClose,
							disabled: deleteIdentityMutation.isPending,
						},
					]}
				/>
			</Box>
		</FormDialog>
	);
};

export default IdentityDeleteDialog;
