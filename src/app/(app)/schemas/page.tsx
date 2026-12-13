"use client";

import { Alert, Box, Button, Container, Stack, TextField, Typography } from "@mui/material";
import { useCallback, useEffect, useState } from "react";
import { PageHeader, ProtectedPage } from "@/components/layout";
import { LoadingState } from "@/components/ui";
import { call } from "@/features/roles/api";
import { FieldsCard } from "@/features/schemas/components/FieldsCard";
import type { Json } from "@/features/schemas/fields";
import { useSchemas } from "@/features/schemas/hooks";

/** The schema as its file has it, when exactly one file next to the configuration is this schema. */
function fileFor(files: { name: string; content: string }[], schema: Json) {
	const matches = files.flatMap(({ name, content }) => {
		if (!name.endsWith(".json")) return [];
		try {
			const parsed = JSON.parse(content);
			const same = schema.$id ? parsed.$id === schema.$id : parsed.title === schema.title;
			return same && parsed.properties?.traits ? [{ name, schema: parsed }] : [];
		} catch {
			return [];
		}
	});
	return matches.length === 1 ? matches[0] : undefined;
}

export default function SchemasPage() {
	const { data: schemas, isLoading, error, refetch } = useSchemas();
	const [files, setFiles] = useState<{ name: string; content: string }[] | null>(null);

	const load = useCallback(() => {
		// Without the configuration mounted the fields are still shown, just not editable.
		call<{ files: { name: string; content: string }[] }>("/api/server-config/files").then(
			(result) => setFiles(result.files),
			() => setFiles([]),
		);
	}, []);
	useEffect(load, [load]);

	// Only there when the configuration is mounted: without it types cannot be added or removed.
	const [kratos, setKratos] = useState<Json>(null);
	const [name, setName] = useState("");
	const [busy, setBusy] = useState(false);
	const [problem, setProblem] = useState("");
	const loadConfig = useCallback(() => {
		call<{ kratos: Json }>("/api/server-config").then(
			(result) => setKratos(result.kratos),
			() => setKratos(null),
		);
	}, []);
	useEffect(loadConfig, [loadConfig]);

	const defaultId = kratos?.identity?.default_schema_id;
	const defaultTitle = (schemas?.find((entry) => entry.id === defaultId)?.schema as Json)?.title || defaultId;
	const flows = kratos?.selfservice?.flows;
	const mail = { verification: !!flows?.verification?.enabled, recovery: !!flows?.recovery?.enabled };

	const change = async (request: Promise<unknown>) => {
		setBusy(true);
		setProblem("");
		try {
			await request;
			setName("");
		} catch (failure) {
			setProblem((failure as Error).message);
		}
		load();
		loadConfig();
		await refetch();
		setBusy(false);
	};

	return (
		<ProtectedPage>
			<PageHeader title="User fields" subtitle="What every account holds, and which of it people can sign in with" />
			<Container maxWidth="md" disableGutters sx={{ ml: 0 }}>
				<Stack spacing={3}>
					{error ? <Alert severity="error">The user fields could not be loaded.</Alert> : null}
					{(isLoading || !files) && !error && <LoadingState variant="section" message="Loading..." />}
					{files &&
						schemas?.map((entry: Json) => {
							const file = fileFor(files, entry.schema);
							const schema = file?.schema || entry.schema;
							const remove = () => {
								if (window.confirm(`Delete the user type "${schema.title || entry.id}"?`)) {
									change(call(`/api/schemas?id=${encodeURIComponent(entry.id)}`, "DELETE"));
								}
							};
							return (
								<FieldsCard
									key={entry.id}
									id={entry.id}
									schema={schema}
									file={file?.name}
									mail={mail}
									onDelete={kratos && entry.id !== defaultId ? remove : undefined}
									onSaved={load}
								/>
							);
						})}
					{problem && <Alert severity="error">{problem}</Alert>}
					{kratos && (
						<Box
							component="form"
							onSubmit={(e: React.FormEvent) => {
								e.preventDefault();
								if (name.trim()) change(call("/api/schemas", "POST", { name }));
							}}
						>
							<Box sx={{ display: "flex", flexWrap: "wrap", gap: 2 }}>
								<TextField size="small" label="New user type" value={name} onChange={(e) => setName(e.target.value)} sx={{ flex: "1 1 14rem" }} />
								<Button type="submit" variant="outlined" disabled={busy || !name.trim()}>
									Create type
								</Button>
							</Box>
							<Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 1 }}>
								It starts as a copy of "{defaultTitle}". People who sign up get "{defaultTitle}"; you pick another type when adding a user.
							</Typography>
						</Box>
					)}
				</Stack>
			</Container>
		</ProtectedPage>
	);
}
