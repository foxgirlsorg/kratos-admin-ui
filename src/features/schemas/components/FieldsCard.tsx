"use client";

import { DeleteOutline } from "@mui/icons-material";
import {
	Alert,
	Box,
	Button,
	Card,
	CardContent,
	Chip,
	Dialog,
	DialogContent,
	DialogTitle,
	FormControlLabel,
	IconButton,
	MenuItem,
	Stack,
	Switch,
	TextField,
	Tooltip,
	Typography,
} from "@mui/material";
import { useEffect, useState } from "react";
import { call } from "@/features/roles/api";
import { type SaveResult, savedMessage } from "@/features/server-config/saved-message";
import * as fields from "../fields";

interface Props {
	id: string;
	schema: fields.Json;
	/** The file next to the Kratos configuration this schema is read from. Without it the fields are only shown. */
	file?: string;
	/** Which e-mail flows Kratos runs; a field only says what it would be used for. */
	mail: { verification: boolean; recovery: boolean };
	/** Given for a type that may be deleted. */
	onDelete?: () => void;
	onSaved: () => void;
}

/** Says what a change does to existing accounts. */
async function affected(id: string, before: fields.Json, after: fields.Json): Promise<string[]> {
	const removed = fields.fieldsOf(before).filter(([key]) => !fields.traitsOf(after).properties[key]);
	const demanded = fields.fieldsOf(after).filter(([key]) => fields.isRequired(after, key) && !fields.isRequired(before, key));
	if (!removed.length && !demanded.length) return [];
	const users = (await call<fields.Json[]>("/api/kratos-admin/admin/identities?page_size=1000")).filter((user) => user.schema_id === id);
	const count = (test: (traits: fields.Json) => boolean) => users.filter((user) => test(user.traits || {})).length;
	return [
		...removed.map(([key, field]) => [field.title || key, count((t) => t[key] !== undefined), "lose their value for the removed field"]),
		...demanded.map(([key, field]) => [field.title || key, count((t) => t[key] === undefined), "cannot save their profile until they fill in the now required field"]),
	]
		.filter(([, accounts]) => accounts)
		.map(([label, accounts, what]) => `${accounts} account(s) ${what} "${label}".`);
}

export function FieldsCard({ id, schema, file, mail, onDelete, onSaved }: Props) {
	const [draft, setDraft] = useState(schema);
	const [label, setLabel] = useState("");
	const [type, setType] = useState("text");
	const [json, setJson] = useState(false);
	const [busy, setBusy] = useState(false);
	const [message, setMessage] = useState<{ severity: "success" | "error"; text: string } | null>(null);

	// A save or a reload brings a new version from disk; the draft starts over from it.
	const stored = JSON.stringify(schema);
	useEffect(() => setDraft(JSON.parse(stored)), [stored]);

	const dirty = JSON.stringify(draft) !== JSON.stringify(schema);
	const signInFields = fields.fieldsOf(draft).filter(([, field]) => fields.signsIn(field)).length;
	const key = fields.keyFor(label);
	const taken = !!fields.traitsOf(draft).properties?.[key];
	const edit = (next: fields.Json) => {
		setMessage(null);
		setDraft(next);
	};

	const save = async () => {
		setBusy(true);
		try {
			const warnings = await affected(id, schema, draft);
			if (!warnings.length || window.confirm(`${warnings.join("\n")}\n\nRemoved values are kept in the panel's backups. Save anyway?`)) {
				const result = await call<SaveResult>("/api/server-config/files", "PUT", { name: file, content: `${JSON.stringify(draft, null, 2)}\n` });
				setMessage(savedMessage(result));
				onSaved();
			}
		} catch (error) {
			setMessage({ severity: "error", text: (error as Error).message });
		}
		setBusy(false);
	};

	return (
		<Card elevation={0} sx={{ border: 1, borderColor: "divider" }}>
			<CardContent>
				<Stack spacing={2}>
					<Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 2 }}>
						<Typography variant="h6">{draft.title || id}</Typography>
						<Box sx={{ display: "flex", gap: 1 }}>
							{onDelete && (
								<Button size="small" color="error" onClick={onDelete}>
									Delete type
								</Button>
							)}
							<Button size="small" color="secondary" onClick={() => setJson(true)}>
								View JSON
							</Button>
						</Box>
					</Box>
					{!file && <Alert severity="info">These fields can be read but not edited here: no matching schema file is mounted.</Alert>}
					{message && <Alert severity={message.severity}>{message.text}</Alert>}

					{fields.fieldsOf(draft).map(([name, field]) => (
						<Box key={name} sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 2, py: 1.5, borderTop: 1, borderColor: "divider" }}>
							<Box sx={{ flex: "1 1 14rem" }}>
								<TextField
									size="small"
									fullWidth
									label="Label"
									value={field.title ?? name}
									disabled={!file}
									onChange={(e) => edit(fields.setLabel(draft, name, e.target.value))}
								/>
								<Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 1, mt: 0.75 }}>
									<Typography variant="caption" color="text.secondary">
										{fields.typeName(field)} · stored as {name}
									</Typography>
									{mail.verification && field["ory.sh/kratos"]?.verification && <Chip size="small" label="Gets verified" />}
									{mail.recovery && field["ory.sh/kratos"]?.recovery && <Chip size="small" label="Recovers the account" />}
								</Box>
							</Box>
							<FormControlLabel
								label="Required"
								control={
									<Switch
										checked={fields.isRequired(draft, name)}
										disabled={!file}
										onChange={(e) => edit(fields.setRequired(draft, name, e.target.checked))}
									/>
								}
							/>
							<FormControlLabel
								label="Signs in with it"
								control={
									<Switch
										checked={fields.signsIn(field)}
										// Turning the last one off would leave no way to type who you are.
										disabled={!file || field.type !== "string" || (fields.signsIn(field) && signInFields === 1)}
										onChange={(e) => edit(fields.setSignsIn(draft, name, e.target.checked))}
									/>
								}
							/>
							<Tooltip title={fields.isProtected(field) ? "Used to sign in or recover accounts, so it stays" : "Remove field"}>
								<span>
									<IconButton
										aria-label={`Remove ${field.title || name}`}
										disabled={!file || fields.isProtected(field)}
										onClick={() => edit(fields.removeField(draft, name))}
									>
										<DeleteOutline />
									</IconButton>
								</span>
							</Tooltip>
						</Box>
					))}

					{file && (
						<>
							<Box
								component="form"
								onSubmit={(e: React.FormEvent) => {
									e.preventDefault();
									if (!key || taken) return;
									edit(fields.addField(draft, label, type));
									setLabel("");
								}}
								sx={{ display: "flex", flexWrap: "wrap", alignItems: "flex-start", gap: 2, pt: 2, borderTop: 1, borderColor: "divider" }}
							>
								<TextField
									size="small"
									label="New field"
									value={label}
									error={taken}
									helperText={taken ? "There is already a field like this" : ""}
									onChange={(e) => setLabel(e.target.value)}
									sx={{ flex: "1 1 14rem" }}
								/>
								<TextField select size="small" label="Kind" value={type} onChange={(e) => setType(e.target.value)} sx={{ minWidth: 160 }}>
									{fields.FIELD_TYPES.map(([value, text]) => (
										<MenuItem key={value} value={value}>
											{text}
										</MenuItem>
									))}
								</TextField>
								<Button type="submit" variant="outlined" disabled={!key || taken}>
									Add field
								</Button>
							</Box>
							<Box sx={{ display: "flex", gap: 1 }}>
								<Button variant="contained" disabled={!dirty || busy} onClick={save}>
									Save changes
								</Button>
								<Button color="secondary" disabled={!dirty || busy} onClick={() => edit(schema)}>
									Discard
								</Button>
							</Box>
						</>
					)}
				</Stack>
			</CardContent>
			<Dialog open={json} onClose={() => setJson(false)} maxWidth="md" fullWidth>
				<DialogTitle>{draft.title || id}</DialogTitle>
				<DialogContent>
					<Box component="pre" sx={{ m: 0, fontSize: "0.8125rem", overflow: "auto" }}>
						{JSON.stringify(draft, null, 2)}
					</Box>
				</DialogContent>
			</Dialog>
		</Card>
	);
}
