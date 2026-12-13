import { Cancel, Save } from "@mui/icons-material";
import Form from "@rjsf/mui";
import validator from "@rjsf/validator-ajv8";
import React, { useState } from "react";
import { Alert, Box, Button, Card, FormControl, InputLabel, MenuItem, Select, Spinner, TextField, Tooltip, Typography } from "@/components/ui";

// Add custom format for tel to avoid validation warnings
validator.ajv.addFormat("tel", {
	type: "string",
	validate: (data: string) => {
		// Basic phone number validation - allow any string that could be a phone number
		return typeof data === "string" && data.length > 0;
	},
});

import type { IdentitySchemaContainer } from "@ory/kratos-client";
import { useRouter } from "next/navigation";
import { useSchemas } from "@/features/schemas/hooks/useSchemas";
import { useCreateIdentity } from "../hooks/useIdentities";
import {
	convertKratosSchemaToRJSF,
	createUISchema,
	FieldTemplate,
	ObjectFieldTemplate,
	ProfileExtra,
	SelectWidget,
	SubmitButton,
	TelWidget,
	TextWidget,
} from "./shared-form-widgets";

interface CreateIdentityFormProps {
	onSuccess?: () => void;
	onCancel?: () => void;
}

const CreateIdentityForm: React.FC<CreateIdentityFormProps> = ({ onSuccess, onCancel }) => {
	const router = useRouter();
	const createIdentityMutation = useCreateIdentity();
	const { data: schemas, isLoading: schemasLoading } = useSchemas();

	const [selectedSchemaId, setSelectedSchemaId] = useState<string>("");
	const [formData, setFormData] = useState<any>({});
	const [password, setPassword] = useState("");
	// Kratos does not check passwords set this way, so its default length is asked for here.
	const passwordOk = password.length >= 8;
	const [formSchema, setFormSchema] = useState<any | null>(null);

	// Custom widgets for better form experience
	const widgets = React.useMemo(
		() => ({
			tel: TelWidget,
			TextWidget: TextWidget,
			SelectWidget: SelectWidget,
			text: TextWidget,
			email: TextWidget,
		}),
		[],
	);

	// Custom templates for Material-UI styling
	const templates = React.useMemo(
		() => ({
			FieldTemplate: FieldTemplate,
			ObjectFieldTemplate: ObjectFieldTemplate,
			SubmitButton: SubmitButton,
		}),
		[],
	);

	const handleSchemaChange = (schemaId: string) => {
		setSelectedSchemaId(schemaId);
		setFormData({});

		if (schemaId && schemas) {
			const selectedSchema = schemas.find((s: IdentitySchemaContainer) => s.id === schemaId);
			if (selectedSchema?.schema) {
				const rjsfSchema = convertKratosSchemaToRJSF(selectedSchema.schema);
				setFormSchema(rjsfSchema);
			}
		} else {
			setFormSchema(null);
		}
	};

	// With a single schema there is nothing to choose.
	const onlySchemaId = schemas?.length === 1 ? schemas[0].id : "";
	React.useEffect(() => {
		if (onlySchemaId) handleSchemaChange(onlySchemaId);
	}, [onlySchemaId]);

	const handleSubmit = async (data: any) => {
		const { formData: submitData } = data;
		if (!passwordOk) return;

		try {
			await createIdentityMutation.mutateAsync({
				schemaId: selectedSchemaId,
				traits: submitData,
				password,
			});

			onSuccess?.();
			router.push("/users");
		} catch (error) {
			console.error("Failed to create identity:", error);
		}
	};

	const handleCancel = () => {
		onCancel?.();
		router.push("/users");
	};

	if (schemasLoading) {
		return (
			<Box display="flex" justifyContent="center" alignItems="center" height="400px">
				<Spinner variant="ring" size="large" />
			</Box>
		);
	}

	return (
		<Card
			variant="bordered"
			sx={{
				p: 4,
				maxWidth: 800,
			}}
		>
			<Typography variant="heading" size="xl" gutterBottom>
				Add a user
			</Typography>

			<Typography variant="subheading" sx={{ mb: 3 }}>
				Fill in the new user's profile.
			</Typography>

			{createIdentityMutation.isError && (
				<Alert variant="inline" severity="error" sx={{ mb: 3 }}>
					Failed to create identity: {(createIdentityMutation.error as any)?.message || "Unknown error"}
				</Alert>
			)}

			<Box sx={{ display: "flex", flexDirection: "column", gap: 3 }}>
				{!onlySchemaId && (
					<FormControl fullWidth required>
						<InputLabel>Profile type</InputLabel>
						<Select
							value={selectedSchemaId}
							label="Profile type"
							onChange={(e) => handleSchemaChange(e.target.value as string)}
							disabled={createIdentityMutation.isPending}
						>
							{schemas?.map((schema: IdentitySchemaContainer) => (
								<MenuItem key={schema.id} value={schema.id}>
									<Tooltip title={`Schema ID: ${schema.id}`} placement="right">
										<span style={{ display: "block", width: "100%" }}>{(schema.schema as any)?.title || schema.id}</span>
									</Tooltip>
								</MenuItem>
							))}
						</Select>
					</FormControl>
				)}

				{selectedSchemaId && formSchema && (
					<Box
						sx={{
							"& .rjsf": {
								"& .field-string": { mb: 0 },
								"& .field-object": { mb: 0 },
								"& .form-group": { mb: 0 },
								"& .control-label": { display: "none" },
								"& .field-description": { display: "none" },
								"& .help-block": { display: "none" },
							},
						}}
					>
						<ProfileExtra.Provider
							value={
								<TextField
									label="Password (8+ characters)"
									type="password"
									autoComplete="new-password"
									required
									fullWidth
									size="small"
									value={password}
									onChange={(e) => setPassword(e.target.value)}
									error={password.length > 0 && !passwordOk}
									disabled={createIdentityMutation.isPending}
								/>
							}
						>
							<Form
								schema={formSchema}
								uiSchema={createUISchema(formSchema)}
								formData={formData}
								onChange={({ formData }) => setFormData(formData)}
								onSubmit={handleSubmit}
								validator={validator}
								customValidate={(_, errors) => {
									// Allow submission even with empty optional fields
									return errors;
								}}
								widgets={widgets}
								templates={templates}
								disabled={createIdentityMutation.isPending}
								showErrorList={false}
								noHtml5Validate
								className="rjsf"
								onError={(errors) => {
									console.error("Form validation errors:", errors);
								}}
							>
								<Box
									sx={{
										display: "flex",
										gap: 2,
										justifyContent: "flex-end",
										mt: 3,
									}}
								>
									<Button variant="outlined" startIcon={<Cancel />} onClick={handleCancel} disabled={createIdentityMutation.isPending} type="button">
										Cancel
									</Button>
									<Button
										type="submit"
										variant="primary"
										startIcon={createIdentityMutation.isPending ? <Spinner variant="inline" size="small" /> : <Save />}
										disabled={createIdentityMutation.isPending || !selectedSchemaId || !passwordOk}
									>
										{createIdentityMutation.isPending ? "Creating..." : "Add user"}
									</Button>
								</Box>
							</Form>
						</ProfileExtra.Provider>
					</Box>
				)}

				{selectedSchemaId && !formSchema && (
					<Box sx={{ display: "flex", gap: 2, justifyContent: "flex-end", mt: 3 }}>
						<Button variant="outlined" startIcon={<Cancel />} onClick={handleCancel} disabled={createIdentityMutation.isPending}>
							Cancel
						</Button>
						<Button variant="primary" disabled>
							No form fields available
						</Button>
					</Box>
				)}
			</Box>
		</Card>
	);
};

export default React.memo(CreateIdentityForm);
