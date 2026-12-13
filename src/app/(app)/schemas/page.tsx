"use client";

import { Alert, Container, Stack } from "@mui/material";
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
	const { data: schemas, isLoading, error } = useSchemas();
	const [files, setFiles] = useState<{ name: string; content: string }[] | null>(null);

	const load = useCallback(() => {
		// Without the configuration mounted the fields are still shown, just not editable.
		call<{ files: { name: string; content: string }[] }>("/api/server-config/files").then(
			(result) => setFiles(result.files),
			() => setFiles([]),
		);
	}, []);
	useEffect(load, [load]);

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
							return <FieldsCard key={entry.id} id={entry.id} schema={schema} file={file?.name} onSaved={load} />;
						})}
				</Stack>
			</Container>
		</ProtectedPage>
	);
}
