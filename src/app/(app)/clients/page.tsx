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
import { DataGrid, type GridColDef, type GridRenderCellParams } from "@mui/x-data-grid";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { ErrorState, StatStrip } from "@/components";
import { SearchBar } from "@/components/forms";
import { ActionBar, PageHeader, ProtectedPage, SectionCard } from "@/components/layout";
import { Box, Card, Chip, Dialog, DialogActions, DialogContent, EmptyState, IconButton, Menu, MenuItem, Typography } from "@/components/ui";
import { formatClientId, getClientType, transformOAuth2ClientForTable, useAllOAuth2Clients, useDeleteOAuth2Client } from "@/features/oauth2-clients";
import { useHydraEnabled } from "@/features/settings/hooks/useSettings";
import { useDialog } from "@/hooks";
import type { OAuth2Client } from "@/services/hydra";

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

	// Table columns
	const columns: GridColDef[] = [
		{
			field: "displayName",
			headerName: "Client Name",
			flex: 1,
			minWidth: 200,
			renderCell: (params: GridRenderCellParams) => (
				<Box>
					<Typography variant="body" sx={{ fontWeight: 500 }}>
						{params.value}
					</Typography>
					<Typography variant="code" sx={{ fontSize: "0.75rem" }}>
						{formatClientId(params.row.id)}
					</Typography>
				</Box>
			),
		},
		{
			field: "grantTypesList",
			headerName: "Grant Types",
			flex: 1,
			minWidth: 250,
			renderCell: (params: GridRenderCellParams) => (
				<Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.5 }}>
					{params.value?.slice(0, 2).map((grantType: string) => (
						<Chip key={grantType} variant="tag" label={grantType.replace("_", " ")} />
					))}
					{params.value?.length > 2 && <Chip variant="tag" label={`+${params.value.length - 2}`} />}
				</Box>
			),
		},
		{
			field: "scopeList",
			headerName: "Scopes",
			flex: 1,
			minWidth: 200,
			renderCell: (params: GridRenderCellParams) => (
				<Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.5 }}>
					{params.value?.slice(0, 3).map((scope: string) => (
						<Chip key={scope} variant="role" label={scope} />
					))}
					{params.value?.length > 3 && <Chip variant="tag" label={`+${params.value.length - 3}`} />}
				</Box>
			),
		},
		{
			field: "client_secret",
			headerName: "Type",
			width: 120,
			renderCell: (params: GridRenderCellParams) => {
				const clientType = getClientType(params.row as OAuth2Client);
				return <Chip variant={clientType === "confidential" ? "role" : "tag"} label={clientType} />;
			},
		},
		{
			field: "createdDate",
			headerName: "Created",
			width: 120,
			renderCell: (params: GridRenderCellParams) => <Typography variant="label">{params.value || "Unknown"}</Typography>,
		},
		{
			field: "actions",
			headerName: "Actions",
			width: 80,
			sortable: false,
			renderCell: (params: GridRenderCellParams) => (
				<IconButton size="small" onClick={(event) => handleMenuClick(event, params.row.id)}>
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
					subtitle="Applications that sign in through this server (OAuth2 clients)"
					actions={
						<ActionBar
							primaryAction={{
								label: "Create Client",
								icon: <AddIcon />,
								onClick: () => router.push("/clients/create"),
							}}
						/>
					}
				/>

				<Box sx={{ mb: 3 }}>
					<StatStrip
						items={[
							{ label: "Services", value: clientsData?.totalCount || 0 },
							{ label: "Public", value: clients.filter((c) => getClientType(c) === "public").length },
							{ label: "Confidential", value: clients.filter((c) => getClientType(c) === "confidential").length },
							{ label: "Use authorization code", value: clients.filter((c) => c.grant_types?.includes("authorization_code")).length },
						]}
					/>
				</Box>

				{/* Search */}
				<SectionCard sx={{ mb: 3 }}>
					<SearchBar value={searchTerm} onChange={setSearchTerm} placeholder="Search clients by name, ID, or owner..." />
				</SectionCard>

				{/* Error Display */}
				{error && (
					<Box sx={{ mb: 3 }}>
						<ErrorState variant="inline" message={`Failed to load OAuth2 clients: ${error.message}`} />
					</Box>
				)}

				{/* Data Grid */}
				<Card variant="bordered">
					<DataGrid
						rows={filteredRows}
						columns={columns}
						loading={isLoading}
						autoHeight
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
						Edit Client
					</MenuItem>
					<MenuItem icon={<DeleteIcon fontSize="small" />} onClick={() => selectedClient && handleDeleteClick(selectedClient)}>
						Delete Client
					</MenuItem>
				</Menu>

				{/* Delete Confirmation Dialog */}
				<Dialog open={deleteDialogOpen} onClose={handleDeleteCancel} title="Delete OAuth2 Client">
					<DialogContent>
						<Typography variant="body">Are you sure you want to delete this OAuth2 client? This action cannot be undone.</Typography>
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
