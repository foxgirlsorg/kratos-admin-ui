"use client";

import { IdentityRoles } from "@/features/roles/IdentityRoles";

import { ArrowBack, Block, CheckCircleOutline, Delete, DeleteSweep, Edit, ExpandMore, Link as LinkIcon, Person, Refresh } from "@mui/icons-material";
import { Accordion, AccordionDetails, AccordionSummary } from "@mui/material";
import { useParams, useRouter } from "next/navigation";
import { Fragment, useState } from "react";
import SyntaxHighlighter from "react-syntax-highlighter";
import { vs2015 } from "react-syntax-highlighter/dist/esm/styles/hljs";
import { StatusBadge } from "@/components";
import { FieldDisplay } from "@/components/display";
import { LoadingState } from "@/components/feedback";
import { ActionBar, FlexBox, PageHeader, ProtectedPage, SectionCard } from "@/components/layout";
import {
	Alert,
	Box,
	Button,
	Card,
	CardContent,
	Dialog,
	DialogActions,
	Divider,
	DottedLoader,
	IconButton,
	Tooltip,
	Typography,
} from "@/components/ui";
import { UserRole } from "@/features/auth";
import { CredentialDeleteDialog } from "@/features/identities/components/CredentialDeleteDialog";
import { IdentityDeleteDialog } from "@/features/identities/components/IdentityDeleteDialog";
import { IdentityEditModal } from "@/features/identities/components/IdentityEditModal";
import { IdentityRecoveryDialog } from "@/features/identities/components/IdentityRecoveryDialog";
import { useIdentity, usePatchIdentity } from "@/features/identities/hooks";
import { SessionDetailDialog } from "@/features/sessions/components/SessionDetailDialog";
import { SessionsTable } from "@/features/sessions/components/SessionsTable";
import { useDeleteIdentitySessions, useIdentitySessions } from "@/features/sessions/hooks";
import { nameOf, PICTURE_TRAITS, pictureOf } from "@/features/users/picture";
import { SignInMethods } from "@/features/users/SignInMethods";
import { UserAvatar } from "@/features/users/UserCell";
import { useSchemas } from "@/features/schemas/hooks";
import { useDialog } from "@/hooks";
import { formatDate } from "@/lib/date-utils";

export default function IdentityDetailPage() {
	const params = useParams();
	const router = useRouter();
	const identityId = params.id as string;
	const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
	const [pendingState, setPendingState] = useState<"active" | "inactive">("active");
	const [credentialToDelete, setCredentialToDelete] = useState<{ type: string; identifier?: string } | null>(null);

	const { isOpen: editModalOpen, open: openEditModal, close: closeEditModal } = useDialog();
	const { isOpen: deleteDialogOpen, open: openDeleteDialog, close: closeDeleteDialog } = useDialog();
	const { isOpen: recoveryDialogOpen, open: openRecoveryDialog, close: closeRecoveryDialog } = useDialog();
	const { isOpen: deleteSessionsDialogOpen, open: openDeleteSessionsDialog, close: closeDeleteSessionsDialog } = useDialog();
	const { isOpen: stateDialogOpen, open: openStateDialog, close: closeStateDialog } = useDialog();

	const { data: identity, isLoading, isError, error: _, refetch } = useIdentity(identityId);
	const patchIdentityMutation = usePatchIdentity();
	const { data: schemas } = useSchemas();
	// Labels as the profile's schema names them ("E-mail", "Display name")
	const fieldTitle = (key: string) => {
		const schema = schemas?.find((entry) => entry.id === identity?.schema_id)?.schema as any;
		return schema?.properties?.traits?.properties?.[key]?.title || key.charAt(0).toUpperCase() + key.slice(1).replace(/_/g, " ");
	};

	// Sessions hooks
	const { data: sessionsData, isLoading: sessionsLoading, error: sessionsError, refetch: refetchSessions } = useIdentitySessions(identityId);
	const deleteSessionsMutation = useDeleteIdentitySessions();

	const handleBack = () => {
		router.push("/users");
	};

	const handleEdit = () => {
		openEditModal();
	};

	const handleEditSuccess = () => {
		refetch(); // Refresh identity data after successful edit
	};

	const handleDelete = () => {
		openDeleteDialog();
	};

	const handleDeleteSuccess = () => {
		// Navigate back to identities list after successful delete
		router.push("/users");
	};

	const handleRecover = () => {
		openRecoveryDialog();
	};

	const handleDeleteAllSessions = () => {
		openDeleteSessionsDialog();
	};

	const handleDeleteAllSessionsConfirm = () => {
		deleteSessionsMutation.mutate(identityId, {
			onSuccess: () => {
				closeDeleteSessionsDialog();
			},
		});
	};

	const handleStateToggle = () => {
		const newState = identity?.state === "active" ? "inactive" : "active";
		setPendingState(newState);
		openStateDialog();
	};

	const handleStateToggleConfirm = () => {
		patchIdentityMutation.mutate(
			{ id: identityId, jsonPatch: [{ op: "replace" as const, path: "/state", value: pendingState }] },
			{
				onSuccess: () => {
					closeStateDialog();
					refetch();
				},
			},
		);
	};

	const handleSessionClick = (sessionId: string) => {
		setSelectedSessionId(sessionId);
	};

	const handleSessionDialogClose = () => {
		setSelectedSessionId(null);
	};

	const handleSessionUpdated = () => {
		refetchSessions();
	};

	if (isLoading) {
		return (
			<ProtectedPage requiredRole={UserRole.ADMIN}>
				<LoadingState variant="page" />
			</ProtectedPage>
		);
	}

	if (isError || !identity) {
		return (
			<ProtectedPage requiredRole={UserRole.ADMIN}>
				<Box sx={{ p: 3 }}>
					<Typography variant="heading" level="h1" color="error">
						User not found
					</Typography>
					<Typography variant="body" style={{ marginBottom: "1.5rem" }}>
						The user with ID &quot;{identityId}&quot; could not be found.
					</Typography>
					<Button variant="primary" onClick={handleBack}>
						Back to users
					</Button>
				</Box>
			</ProtectedPage>
		);
	}

	const traits = identity.traits as Record<string, unknown>;

	return (
		<ProtectedPage requiredRole={UserRole.ADMIN}>
			<Box>
				<PageHeader
					title={
						<FlexBox align="center" gap={2}>
							<IconButton onClick={handleBack} aria-label="Go back">
								<ArrowBack />
							</IconButton>
							<UserAvatar name={nameOf(traits) || "?"} picture={pictureOf(traits)} size={56} />
							<Box>
								<Typography variant="heading" level="h1">
									{nameOf(traits) || "User"}
								</Typography>
								<Box sx={{ display: "flex", alignItems: "center", gap: 1, color: "text.secondary", fontSize: "0.875rem" }}>
									{String(traits?.email || "")}
									<StatusBadge
										status={identity.state === "active" ? "active" : "inactive"}
										label={identity.state === "active" ? "Active" : "Blocked"}
									/>
								</Box>
							</Box>
						</FlexBox>
					}
					actions={
						<FlexBox gap={1}>
							<Tooltip content="Refresh">
								<IconButton onClick={() => refetch()} aria-label="Refresh">
									<Refresh />
								</IconButton>
							</Tooltip>
							<Button variant="outlined" onClick={handleEdit}>
								<Edit style={{ marginRight: "0.5rem" }} />
								Edit
							</Button>
							<Button variant="outlined" onClick={handleRecover}>
								<LinkIcon style={{ marginRight: "0.5rem" }} />
								Recover
							</Button>
							<Button
								variant={identity.state === "active" ? "outlined" : "primary"}
								onClick={handleStateToggle}
								disabled={patchIdentityMutation.isPending}
							>
								{identity.state === "active" ? (
									<>
										<Block style={{ marginRight: "0.5rem" }} />
										Deactivate
									</>
								) : (
									<>
										<CheckCircleOutline style={{ marginRight: "0.5rem" }} />
										Activate
									</>
								)}
							</Button>
							<Button variant="danger" onClick={handleDelete}>
								<Delete style={{ marginRight: "0.5rem" }} />
								Delete
							</Button>
						</FlexBox>
					}
				/>

				<Box sx={{ display: "flex", flexDirection: "column", gap: 3 }}>
					<Box sx={{ display: "grid", gap: 3, gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" }, alignItems: "start" }}>
						<SectionCard title="Profile">
							<Box sx={{ display: "grid", gridTemplateColumns: "minmax(90px, auto) 1fr", columnGap: 3, rowGap: 1.25, fontSize: "0.875rem" }}>
								{Object.entries(traits || {})
									.filter(([key]) => !PICTURE_TRAITS.includes(key))
									.map(([key, value]) => (
										<Fragment key={key}>
											<Box sx={{ color: "text.disabled" }}>{fieldTitle(key)}</Box>
											<Box sx={{ overflowWrap: "anywhere" }}>{typeof value === "object" ? JSON.stringify(value) : String(value)}</Box>
										</Fragment>
									))}
								<Box sx={{ color: "text.disabled" }}>Joined</Box>
								<Box>{formatDate(identity.created_at || "")}</Box>
								<Box sx={{ color: "text.disabled" }}>Last change</Box>
								<Box>{formatDate(identity.updated_at || "")}</Box>
							</Box>
						</SectionCard>
						<IdentityRoles identityId={identity.id} onSaved={() => refetch()} />
					</Box>

					<SignInMethods identity={identity} onRemove={setCredentialToDelete} />

					{/* Sessions Section */}
					<Box>
						<Card elevation={0} sx={{ border: 1, borderColor: "divider" }}>
							<CardContent>
								<Box
									sx={{
										display: "flex",
										justifyContent: "space-between",
										alignItems: "center",
										mb: 2,
									}}
								>
									<Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
										<Person color="primary" />
										<Typography variant="h6">Sessions</Typography>
									</Box>
									<Box sx={{ display: "flex", gap: 1 }}>
										<Tooltip title="Refresh Sessions">
											<IconButton onClick={() => refetchSessions()} size="small">
												<Refresh />
											</IconButton>
										</Tooltip>
										<Button
											variant="danger"
											size="small"
											startIcon={<DeleteSweep />}
											onClick={handleDeleteAllSessions}
											disabled={deleteSessionsMutation.isPending || sessionsLoading || !sessionsData?.data?.length}
										>
											Delete All Sessions
										</Button>
									</Box>
								</Box>
								<Divider sx={{ mb: 2 }} />

								{sessionsError ? (
									<Alert severity="error" sx={{ mb: 2 }}>
										Failed to load sessions: {sessionsError.message}
									</Alert>
								) : sessionsLoading ? (
									<Box sx={{ display: "flex", justifyContent: "center", py: 4 }}>
										<DottedLoader />
									</Box>
								) : !sessionsData?.data?.length ? (
									<Box sx={{ textAlign: "center", py: 4 }}>
										<Typography variant="body2" color="text.secondary">
											Not signed in anywhere
										</Typography>
									</Box>
								) : (
									<>
										<SessionsTable
											key={sessionsData.headers?.etag || "identity-sessions"} // Force re-render when data updates
											sessions={sessionsData.data}
											isLoading={false}
											isFetchingNextPage={false}
											searchQuery=""
											onSessionClick={handleSessionClick}
											hideUser
										/>
										<Box sx={{ mt: 2, textAlign: "center" }}>
											<Typography variant="body2" color="text.secondary">
												{sessionsData.data.length} {sessionsData.data.length === 1 ? "session" : "sessions"}
											</Typography>
										</Box>
									</>
								)}
							</CardContent>
						</Card>
					</Box>

					<Accordion variant="outlined" disableGutters>
						<AccordionSummary expandIcon={<ExpandMore />}>
							<Box>
								<Typography variant="heading" size="sm">
									Advanced
								</Typography>
								<Box sx={{ fontSize: "0.8125rem", color: "text.disabled" }}>Database id, metadata and the raw record</Box>
							</Box>
						</AccordionSummary>
						<AccordionDetails>
							<Box sx={{ mb: 2 }}>
								<FieldDisplay label="User id" value={identity.id} valueType="code" copyable />
							</Box>
							<SyntaxHighlighter
								language="json"
								style={vs2015}
								customStyle={{ margin: 0, padding: "1rem", fontSize: "0.8125rem", background: "transparent", maxHeight: "60vh" }}
								wrapLongLines
							>
								{JSON.stringify(identity, null, 2)}
							</SyntaxHighlighter>
						</AccordionDetails>
					</Accordion>
				</Box>

				{/* Edit Modal */}
				<IdentityEditModal open={editModalOpen} onClose={closeEditModal} identity={identity} onSuccess={handleEditSuccess} />

				{/* Recovery Dialog */}
				<IdentityRecoveryDialog open={recoveryDialogOpen} onClose={closeRecoveryDialog} identity={identity} />

				{/* Delete Dialog */}
				<IdentityDeleteDialog open={deleteDialogOpen} onClose={closeDeleteDialog} identity={identity} onSuccess={handleDeleteSuccess} />

				{/* Credential Delete Dialog */}
				{credentialToDelete && (
					<CredentialDeleteDialog
						open={true}
						onClose={() => setCredentialToDelete(null)}
						identityId={identityId}
						credentialType={credentialToDelete.type}
						identifier={credentialToDelete.identifier}
						onSuccess={() => refetch()}
					/>
				)}

				{/* Delete All Sessions Dialog */}
				<Dialog open={deleteSessionsDialogOpen} onClose={closeDeleteSessionsDialog} title="Delete All Sessions" maxWidth="sm">
					<Alert severity="warning" style={{ marginBottom: "1rem" }}>
						This action will sign this user out everywhere. The user will be logged out from all devices.
					</Alert>
					<Typography variant="body">Are you sure you want to sign this user out everywhere? This action cannot be undone.</Typography>
					{deleteSessionsMutation.error && (
						<Alert severity="error" style={{ marginTop: "1rem" }}>
							Failed to delete sessions: {deleteSessionsMutation.error.message}
						</Alert>
					)}
					<DialogActions>
						<ActionBar
							align="right"
							primaryAction={{
								label: deleteSessionsMutation.isPending ? "Deleting..." : "Delete All Sessions",
								onClick: handleDeleteAllSessionsConfirm,
								disabled: deleteSessionsMutation.isPending,
							}}
							secondaryActions={[
								{
									label: "Cancel",
									onClick: closeDeleteSessionsDialog,
								},
							]}
						/>
					</DialogActions>
				</Dialog>

				{/* State Toggle Confirmation Dialog */}
				<Dialog
					open={stateDialogOpen}
					onClose={closeStateDialog}
					title={pendingState === "active" ? "Activate user" : "Deactivate user"}
					maxWidth="sm"
				>
					<Alert severity="warning" style={{ marginBottom: "1rem" }}>
						{pendingState === "inactive"
							? "Deactivating this user will prevent the user from signing in. All active sessions will remain until they expire."
							: "Activating this user will allow the user to sign in again."}
					</Alert>
					<Typography variant="body">Are you sure you want to {pendingState === "active" ? "activate" : "deactivate"} this user?</Typography>
					{patchIdentityMutation.error && (
						<Alert severity="error" style={{ marginTop: "1rem" }}>
							Failed to update identity state: {patchIdentityMutation.error.message}
						</Alert>
					)}
					<DialogActions>
						<ActionBar
							align="right"
							primaryAction={{
								label: patchIdentityMutation.isPending ? "Updating..." : pendingState === "active" ? "Activate" : "Deactivate",
								onClick: handleStateToggleConfirm,
								disabled: patchIdentityMutation.isPending,
							}}
							secondaryActions={[
								{
									label: "Cancel",
									onClick: closeStateDialog,
								},
							]}
						/>
					</DialogActions>
				</Dialog>

				{/* Session Detail Dialog */}
				{selectedSessionId && (
					<SessionDetailDialog open={true} onClose={handleSessionDialogClose} sessionId={selectedSessionId} onSessionUpdated={handleSessionUpdated} />
				)}
			</Box>
		</ProtectedPage>
	);
}
