"use client";

import { Delete } from "@mui/icons-material";
import {
	Alert,
	Button,
	Card,
	CardContent,
	Checkbox,
	Container,
	IconButton,
	MenuItem,
	Stack,
	Table,
	TableBody,
	TableCell,
	TableContainer,
	TableHead,
	TableRow,
	TextField,
	Typography,
} from "@mui/material";
import { useState } from "react";
import { PageHeader, ProtectedPage } from "@/components/layout";
import { useRoleChange, useRoles } from "@/features/roles/api";

export default function RolesPage() {
	const { data, error } = useRoles();
	const change = useRoleChange();
	const [name, setName] = useState("");
	const [description, setDescription] = useState("");

	const toggle = (id: string, roles: string[], role: string) =>
		change.mutate({
			method: "PUT",
			body: { id, roles: roles.includes(role) ? roles.filter((entry) => entry !== role) : [...roles, role] },
		});

	return (
		<ProtectedPage>
			<PageHeader title="Roles" subtitle="Labels you give people. Services receive them at the next sign-in; one of them opens this panel." />
			<Container maxWidth="lg" disableGutters sx={{ ml: 0 }}>
				<Stack spacing={3}>
					{(error || change.error) && <Alert severity="error">{(error || change.error)?.message}</Alert>}
					<Card elevation={0} sx={{ border: 1, borderColor: "divider" }}>
						<CardContent>
							<Stack
								component="form"
								direction={{ xs: "column", sm: "row" }}
								spacing={2}
								onSubmit={(event) => {
									event.preventDefault();
									change.mutate({ method: "POST", body: { name, description } }, { onSuccess: () => setName("") });
								}}
							>
								<TextField size="small" label="Role name" value={name} onChange={(e) => setName(e.target.value)} required />
								<TextField size="small" label="Description" value={description} onChange={(e) => setDescription(e.target.value)} fullWidth />
								<Button type="submit" variant="contained" disabled={change.isPending}>
									Save
								</Button>
							</Stack>
							<TextField
								select
								size="small"
								label="Role that opens this panel"
								helperText="You can only pick a role you hold yourself"
								value={data?.adminRole ?? ""}
								disabled={!data || change.isPending}
								onChange={(e) => change.mutate({ method: "PATCH", body: { adminRole: e.target.value } })}
								sx={{ mt: 3, minWidth: 280 }}
							>
								{data?.roles.map((role) => (
									<MenuItem key={role.name} value={role.name}>
										{role.name}
									</MenuItem>
								))}
							</TextField>
							<Table size="small" sx={{ mt: 2 }}>
								<TableBody>
									{data?.roles.map((role) => (
										<TableRow key={role.name}>
											<TableCell sx={{ fontWeight: 600 }}>{role.name}</TableCell>
											<TableCell>{role.description || (role.name === data.adminRole ? "Can open this panel" : "")}</TableCell>
											<TableCell align="right">
												<IconButton
													aria-label={`Delete ${role.name}`}
													disabled={role.name === data.adminRole || change.isPending}
													onClick={() => {
														if (window.confirm(`Delete ${role.name} and remove it from every user?`)) {
															change.mutate({ method: "DELETE", query: `?name=${encodeURIComponent(role.name)}` });
														}
													}}
												>
													<Delete fontSize="small" />
												</IconButton>
											</TableCell>
										</TableRow>
									))}
								</TableBody>
							</Table>
						</CardContent>
					</Card>

					<Card elevation={0} sx={{ border: 1, borderColor: "divider" }}>
						<CardContent>
							<Typography variant="h6" gutterBottom>
								Who has what
							</Typography>
							<TableContainer>
								<Table size="small">
									<TableHead>
										<TableRow>
											<TableCell>User</TableCell>
											{data?.roles.map((role) => (
												<TableCell key={role.name} align="center">
													{role.name}
												</TableCell>
											))}
										</TableRow>
									</TableHead>
									<TableBody>
										{data?.identities.map((user) => (
											<TableRow key={user.id}>
												<TableCell>
													{user.label}
													{!user.active && " (inactive)"}
												</TableCell>
												{data.roles.map((role) => (
													<TableCell key={role.name} align="center">
														<Checkbox
															checked={user.roles.includes(role.name)}
															disabled={change.isPending}
															onChange={() => toggle(user.id, user.roles, role.name)}
															inputProps={{ "aria-label": `${role.name} for ${user.label}` }}
														/>
													</TableCell>
												))}
											</TableRow>
										))}
									</TableBody>
								</Table>
							</TableContainer>
						</CardContent>
					</Card>
				</Stack>
			</Container>
		</ProtectedPage>
	);
}
