"use client";

import {
	Add as AddIcon,
	CloudOff as CloudOffIcon,
	Delete as DeleteIcon,
	Edit as EditIcon,
	MoreVert as MoreVertIcon,
	Settings as SettingsIcon,
	Visibility as ViewIcon,
} from "@mui/icons-material";
import { Avatar } from "@mui/material";
import { DataGrid, type GridColDef, type GridRenderCellParams } from "@mui/x-data-grid";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { ErrorState } from "@/components";
import { SearchBar } from "@/components/forms";
import { ActionBar, PageHeader, ProtectedPage, SectionCard } from "@/components/layout";
import { Box, Card, Chip, Dialog, DialogActions, DialogContent, EmptyState, IconButton, Menu, MenuItem, Typography } from "@/components/ui";
import { formatClientId, getClientType, transformOAuth2ClientForTable, useAllOAuth2Clients, useDeleteOAuth2Client } from "@/features/oauth2-clients";
import { useHydraEnabled } from "@/features/settings/hooks/useSettings";
import { useDialog } from "@/hooks";
import type { OAuth2Client } from "@/services/hydra";

const hostOf = (url?: string) => {
	try {
		return url ? new URL(url).host : "";
	} catch {
		return url || "";
	}
};

export default function OAuth2ClientsPage() {
	const router = useRouter();
	const [searchTerm, setSearchTerm] = useState("");
	const [selectedClient, setSelectedClient] = useState<string | null>(null);
	const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null);
	const [clientToDelete, setClientToDelete] = useState<string | null>(null);
	const { isOpen: deleteDialogOpen, open: openDeleteDialog, close: closeDeleteDialog } = useDialog();

	// Check if Hydra is enabled
	const hydraEnabled = useHydraEnabled();

	// Hooks
	const { data: clientsData, isLoading, error } = useAllOAuth2Clients();
	const deleteClientMutation = useDeleteOAuth2Client();

	// Transform data for display
	const clients = useMemo(() => clientsData?.clients || [], [clientsData]);
	const tableRows = useMemo(() => clients.map(transformOAuth2ClientForTable), [clients]);

	// Filter clients based on search
	const filteredRows = useMemo(
		() =>
			tableRows.filter(
				(row) =>
					row.displayName.toLowerCase().includes(searchTerm.toLowerCase()) ||
					row.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
					row.owner?.toLowerCase().includes(searchTerm.toLowerCase()),
			),
		[tableRows, searchTerm],
	);

	// Handle menu actions
	const handleMenuClick = (event: React.MouseEvent<HTMLElement>, clientId: string) => {
		event.stopPropagation();
		setSelectedClient(clientId);
		setMenuAnchor(event.currentTarget);
	};

	const handleMenuClose = () => {
		setMenuAnchor(null);
		setSelectedClient(null);
	};

	const handleView = (clientId: string) => {
		router.push(`/clients/${clientId}`);
		handleMenuClose();
	};

	const handleEdit = (clientId: string) => {
		router.push(`/clients/${clientId}/edit`);
		handleMenuClose();
	};

	const handleDeleteClick = (clientId: string) => {
		setClientToDelete(clientId);
		openDeleteDialog();
		handleMenuClose();
	};

	const handleDeleteConfirm = async () => {
		if (!clientToDelete) return;

		try {
			await deleteClientMutation.mutateAsync(clientToDelete);
			closeDeleteDialog();
			setClientToDelete(null);
		} catch (error) {
			console.error("Failed to delete client:", error);
		}
	};

	const handleDeleteCancel = () => {
		closeDeleteDialog();
		setClientToDelete(null);
	};

	// Table columns: what someone looking for a service needs; the OAuth2 details are on its own page
	const columns: GridColDef[] = [
		{
			field: "displayName",
			headerName: "Service",
			flex: 1,
			minWidth: 260,
			renderCell: (params: GridRenderCellParams) => (
				<Box sx={{ display: "flex", alignItems: "center", gap: 1.5, minWidth: 0 }}>
					<Avatar variant="rounded" src={(params.row as OAuth2Client).logo_uri || undefined} alt="" sx={{ width: 32, height: 32 }}>
						{String(params.value).charAt(0).toUpperCase()}
					</Avatar>
					<Box sx={{ minWidth: 0, lineHeight: 1.35 }}>
						<Box sx={{ fontWeight: 500 }}>{params.value}</Box>
						<Box sx={{ fontSize: "0.75rem", color: "text.disabled" }}>{formatClientId(params.row.id)}</Box>
					</Box>
				</Box>
			),
		},
		{
			field: "address",
			headerName: "Address",
			flex: 1,
			minWidth: 220,
			valueGetter: (_value, row) => hostOf((row as OAuth2Client).redirect_uris?.[0]),
		},
		{
			field: "kind",
			headerName: "Type",
			width: 220,
			valueGetter: (_value, row) => (getClientType(row as OAuth2Client) === "public" ? "No secret (browser app)" : "Has a secret (server app)"),
		},
		{
			field: "actions",
			headerName: "",
			width: 64,
			sortable: false,
			disableColumnMenu: true,
			renderCell: (params: GridRenderCellParams) => (
				<IconButton size="small" aria-label="Actions" onClick={(event) => handleMenuClick(event, params.row.id)}>
					<MoreVertIcon />
				</IconButton>
			),
		},
	];

	// Show empty state when Hydra is disabled
	if (!hydraEnabled) {
		return (
			<ProtectedPage>
				<Box>
					<PageHeader title="Services" subtitle="Applications that sign in through this server (OAuth2 clients)" />
					<Card variant="bordered" sx={{ mt: 3 }}>
						<EmptyState
							icon={CloudOffIcon}
							title="Hydra Integration Disabled"
							description="Hydra integration is currently disabled. Enable it in Settings to manage OAuth2 clients."
							action={{
								label: "Go to Settings",
								onClick: () => router.push("/server"),
								icon: <SettingsIcon />,
							}}
						/>
					</Card>
				</Box>
			</ProtectedPage>
		);
	}

	return (
		<ProtectedPage>
			<Box>
				<PageHeader
					title="Services"
					subtitle="Apps and sites that let people sign in with their account here"
					actions={
						<ActionBar
							primaryAction={{
								label: "Add service",
								icon: <AddIcon />,
								onClick: () => router.push("/clients/create"),
							}}
						/>
					}
				/>

				{/* Search */}
				<SectionCard sx={{ mb: 3 }}>
					<SearchBar value={searchTerm} onChange={setSearchTerm} placeholder="Search services" />
				</SectionCard>

				{/* Error Display */}
				{error && (
					<Box sx={{ mb: 3 }}>
						<ErrorState variant="inline" message={`Failed to load services: ${error.message}`} />
					</Box>
				)}

				{/* Data Grid */}
				<Card variant="bordered">
					<DataGrid
						rows={filteredRows}
						columns={columns}
						loading={isLoading}
						autoHeight
						rowHeight={60}
						disableRowSelectionOnClick
						onRowClick={(params) => router.push(`/clients/${params.row.id}`)}
						initialState={{
							pagination: {
								paginationModel: { pageSize: 25 },
							},
						}}
						pageSizeOptions={[10, 25, 50, 100]}
					/>
				</Card>

				{/* Context Menu */}
				<Menu anchorEl={menuAnchor} open={Boolean(menuAnchor)} onClose={handleMenuClose}>
					<MenuItem icon={<ViewIcon fontSize="small" />} onClick={() => selectedClient && handleView(selectedClient)}>
						View Details
					</MenuItem>
					<MenuItem icon={<EditIcon fontSize="small" />} onClick={() => selectedClient && handleEdit(selectedClient)}>
						Edit service
					</MenuItem>
					<MenuItem icon={<DeleteIcon fontSize="small" />} onClick={() => selectedClient && handleDeleteClick(selectedClient)}>
						Delete service
					</MenuItem>
				</Menu>

				{/* Delete Confirmation Dialog */}
				<Dialog open={deleteDialogOpen} onClose={handleDeleteCancel} title="Delete service">
					<DialogContent>
						<Typography variant="body">
							Are you sure you want to delete this service? People will no longer be able to sign in to it. This cannot be undone.
						</Typography>
					</DialogContent>
					<DialogActions>
						<ActionBar
							align="right"
							primaryAction={{
								label: "Delete",
								onClick: handleDeleteConfirm,
								loading: deleteClientMutation.isPending,
								disabled: deleteClientMutation.isPending,
							}}
							secondaryActions={[
								{
									label: "Cancel",
									onClick: handleDeleteCancel,
									variant: "outlined",
								},
							]}
						/>
					</DialogActions>
				</Dialog>
			</Box>
		</ProtectedPage>
	);
}
