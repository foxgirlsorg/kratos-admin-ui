"use client";

import { Delete, Tune } from "@mui/icons-material";
import {
	Alert,
	Button,
	Card,
	CardContent,
	Container,
	FormControlLabel,
	IconButton,
	MenuItem,
	Stack,
	Switch,
	Tab,
	Tabs,
	TextField,
	Typography,
} from "@mui/material";
import { useCallback, useEffect, useState } from "react";
import { PageHeader, ProtectedPage } from "@/components/layout";
import { call } from "@/features/roles/api";
import { FileEditor } from "@/features/server-config/FileEditor";
import { SchemaForm } from "@/features/server-config/SchemaForm";

type Json = any;
type Service = "kratos" | "hydra";
type Field = { path: string; label: string; type?: "switch" | "number" | "text" | "select"; options?: string[]; help?: string };

const AAL = ["aal1", "highest_available"];
const METHODS = "selfservice.methods";
const TABS: { label: string; service: Service; fields?: Field[] }[] = [
	{
		label: "Sign-in",
		service: "kratos",
		fields: [
			{ path: `${METHODS}.password.enabled`, label: "Passwords", type: "switch" },
			{ path: `${METHODS}.password.config.min_password_length`, label: "Minimum password length", type: "number" },
			{ path: `${METHODS}.password.config.haveibeenpwned_enabled`, label: "Reject leaked passwords", type: "switch" },
			{ path: `${METHODS}.totp.enabled`, label: "Authenticator app codes", type: "switch" },
			{ path: `${METHODS}.webauthn.enabled`, label: "Security keys and passkeys", type: "switch" },
			{ path: `${METHODS}.lookup_secret.enabled`, label: "Backup codes", type: "switch" },
			{ path: `${METHODS}.code.enabled`, label: "E-mail codes", type: "switch" },
			{ path: `${METHODS}.oidc.enabled`, label: "Social providers", type: "switch" },
		],
	},
	{
		label: "Accounts",
		service: "kratos",
		fields: [
			{ path: "selfservice.flows.registration.enabled", label: "Open registration", type: "switch" },
			{ path: "selfservice.flows.recovery.enabled", label: "Account recovery", type: "switch" },
			{ path: "selfservice.flows.verification.enabled", label: "E-mail verification", type: "switch" },
			{ path: "session.lifespan", label: "Session length", help: "For example 720h" },
			{ path: "selfservice.flows.settings.privileged_session_max_age", label: "Ask again before sensitive changes after" },
			{ path: "session.whoami.required_aal", label: "Second factor at sign-in", type: "select", options: AAL },
			{ path: "selfservice.flows.settings.required_aal", label: "Second factor for account settings", type: "select", options: AAL },
		],
	},
	{ label: "Social providers", service: "kratos" },
	{ label: "E-mail", service: "kratos" },
	{
		label: "Tokens",
		service: "hydra",
		fields: [
			{ path: "ttl.access_token", label: "Access token lifetime" },
			{ path: "ttl.id_token", label: "ID token lifetime" },
			{ path: "ttl.refresh_token", label: "Refresh token lifetime" },
			{ path: "ttl.auth_code", label: "Authorization code lifetime" },
			{ path: "ttl.login_consent_request", label: "Time allowed to finish signing in" },
		],
	},
	{ label: "All Kratos settings", service: "kratos" },
	{ label: "All Hydra settings", service: "hydra" },
	{ label: "Files", service: "kratos" },
	{ label: "Raw: Kratos", service: "kratos" },
	{ label: "Raw: Hydra", service: "hydra" },
];

const get = (object: Json, path: string) => path.split(".").reduce((node, key) => node?.[key], object);
const put = (object: Json, path: string, value: unknown) => {
	const copy = structuredClone(object);
	const keys = path.split(".");
	let node = copy;
	for (const key of keys.slice(0, -1)) {
		node[key] ??= {};
		node = node[key];
	}
	const last = keys[keys.length - 1];
	if (value === "") delete node[last];
	else node[last] = value;
	return copy;
};

const PROVIDERS = ["generic", "google", "github", "discord", "microsoft", "apple", "gitlab", "slack", "facebook", "twitch"];
const PROVIDER_PATH = `${METHODS}.oidc.config.providers`;

export default function ServerSettingsPage() {
	const [tab, setTab] = useState(0);
	const [configs, setConfigs] = useState<Record<Service, Json> | null>(null);
	const [smtp, setSmtp] = useState<Json>(null);
	const [raw, setRaw] = useState("");
	const [meta, setMeta] = useState<{ schemas: Record<Service, Json>; locked: string[] } | null>(null);
	const [busy, setBusy] = useState(false);
	const [message, setMessage] = useState<{ severity: "success" | "error" | "warning"; text: string } | null>(null);

	const load = useCallback(
		() =>
			call<Json>("/api/server-config").then(
				(data) => {
					setConfigs({ kratos: data.kratos, hydra: data.hydra });
					setSmtp(data.smtp);
					setMeta({ schemas: data.schemas, locked: data.locked });
				},
				(error: Error) => setMessage({ severity: "error", text: error.message }),
			),
		[],
	);
	useEffect(() => {
		load();
	}, [load]);

	const current = TABS[tab];
	const config = configs?.[current.service];
	const advanced = current.label.startsWith("Raw");
	const everything = current.label.startsWith("All ");

	useEffect(() => {
		if (advanced && config) setRaw(JSON.stringify(config, null, 2));
	}, [advanced, config]);

	const set = (path: string, value: unknown) => setConfigs((all) => all && { ...all, [current.service]: put(all[current.service], path, value) });
	const providers: Json[] = (config && get(config, PROVIDER_PATH)) || [];
	const setProvider = (index: number, key: string, value: unknown) =>
		set(
			PROVIDER_PATH,
			providers.map((entry, i) => (i === index ? put(entry, key, value) : entry)),
		);

	const save = async () => {
		setBusy(true);
		setMessage(null);
		try {
			const body = {
				service: current.service,
				config: advanced ? JSON.parse(raw) : config,
				smtp: current.label === "E-mail" ? smtp : undefined,
			};
			const result = await call<{ healthy: boolean; backup: string }>("/api/server-config", "PUT", body);
			setMessage(
				result.healthy
					? { severity: "success", text: `Saved. Previous version kept as ${result.backup}.` }
					: { severity: "warning", text: `Saved, but ${current.service} is not answering. Previous version: ${result.backup}.` },
			);
			await load();
		} catch (error) {
			setMessage({ severity: "error", text: (error as Error).message });
		} finally {
			setBusy(false);
		}
	};

	return (
		<ProtectedPage>
			<PageHeader title="Server settings" subtitle="Kratos and Hydra configuration files" icon={<Tune sx={{ fontSize: 32, color: "white" }} />} />
			<Container maxWidth="md">
				<Stack spacing={2}>
					<Tabs value={tab} onChange={(_, value) => setTab(value)} variant="scrollable" scrollButtons="auto">
						{TABS.map((entry) => (
							<Tab key={entry.label} label={entry.label} />
						))}
					</Tabs>
					{message && <Alert severity={message.severity}>{message.text}</Alert>}
					{config && (
						<Card elevation={0} sx={{ border: 1, borderColor: "divider" }}>
							<CardContent>
								<Stack spacing={2.5}>
									{current.fields?.map((field) =>
										field.type === "switch" ? (
											<FormControlLabel
												key={field.path}
												label={field.label}
												control={<Switch checked={!!get(config, field.path)} onChange={(e) => set(field.path, e.target.checked)} />}
											/>
										) : (
											<TextField
												key={field.path}
												select={field.type === "select"}
												type={field.type === "number" ? "number" : "text"}
												label={field.label}
												helperText={field.help}
												value={get(config, field.path) ?? ""}
												onChange={(e) =>
													set(field.path, field.type === "number" && e.target.value !== "" ? Number(e.target.value) : e.target.value)
												}
											>
												{field.options?.map((option) => (
													<MenuItem key={option} value={option}>
														{option}
													</MenuItem>
												))}
											</TextField>
										),
									)}

									{current.label === "Social providers" && (
										<>
											{providers.map((provider, index) => (
												// biome-ignore lint/suspicious/noArrayIndexKey: the id is editable, so it cannot be the key
												<Card key={index} variant="outlined">
													<CardContent>
														<Stack spacing={2}>
															<Stack direction="row" justifyContent="space-between">
																<Typography variant="subtitle1">{provider.label || provider.id || "New provider"}</Typography>
																<IconButton
																	aria-label="Remove provider"
																	onClick={() =>
																		set(
																			PROVIDER_PATH,
																			providers.filter((_, i) => i !== index),
																		)
																	}
																>
																	<Delete fontSize="small" />
																</IconButton>
															</Stack>
															<TextField
																label="ID"
																helperText="Part of the callback address: /self-service/methods/oidc/callback/<id>"
																value={provider.id ?? ""}
																onChange={(e) => setProvider(index, "id", e.target.value)}
															/>
															<TextField
																select
																label="Type"
																value={provider.provider ?? "generic"}
																onChange={(e) => setProvider(index, "provider", e.target.value)}
															>
																{PROVIDERS.map((name) => (
																	<MenuItem key={name} value={name}>
																		{name}
																	</MenuItem>
																))}
															</TextField>
															{["label", "client_id", "client_secret", "issuer_url"].map((key) => (
																<TextField
																	key={key}
																	label={key.replace(/_/g, " ")}
																	type={key === "client_secret" ? "password" : "text"}
																	value={provider[key] ?? ""}
																	onChange={(e) => setProvider(index, key, e.target.value)}
																/>
															))}
															<TextField
																label="Scopes"
																helperText="Separated by spaces"
																value={(provider.scope || []).join(" ")}
																onChange={(e) => setProvider(index, "scope", e.target.value.split(" "))}
															/>
														</Stack>
													</CardContent>
												</Card>
											))}
											<Button
												variant="outlined"
												onClick={() =>
													set(PROVIDER_PATH, [
														...providers,
														{ id: "", provider: "generic", mapper_url: providers[0]?.mapper_url ?? "", scope: ["openid", "email"] },
													])
												}
											>
												Add provider
											</Button>
										</>
									)}

									{current.label === "E-mail" && smtp && (
										<>
											{(["host", "port", "user", "password"] as const).map((key) => (
												<TextField
													key={key}
													label={`Mail ${key}`}
													type={key === "password" ? "password" : "text"}
													value={smtp[key]}
													onChange={(e) => setSmtp({ ...smtp, [key]: e.target.value })}
												/>
											))}
											<TextField select label="Security" value={smtp.scheme} onChange={(e) => setSmtp({ ...smtp, scheme: e.target.value })}>
												<MenuItem value="smtps">TLS from the start (smtps)</MenuItem>
												<MenuItem value="smtp">STARTTLS (smtp)</MenuItem>
											</TextField>
											{["from_address", "from_name"].map((key) => (
												<TextField
													key={key}
													label={key.replace("_", " ")}
													value={get(config, `courier.smtp.${key}`) ?? ""}
													onChange={(e) => set(`courier.smtp.${key}`, e.target.value)}
												/>
											))}
										</>
									)}

									{everything && meta && (
										<SchemaForm
											key={current.service}
											schema={meta.schemas[current.service]}
											value={config}
											locked={meta.locked}
											onChange={(path, value) => set(path.join("."), value === undefined ? "" : value)}
										/>
									)}

									{current.label === "Files" && <FileEditor />}

									{advanced && (
										<TextField
											multiline
											minRows={16}
											maxRows={32}
											label="Configuration (secrets are masked; deployment keys cannot be changed)"
											value={raw}
											onChange={(e) => setRaw(e.target.value)}
											slotProps={{ htmlInput: { style: { fontFamily: "monospace", fontSize: 13 } } }}
										/>
									)}

									{current.label !== "Files" && (
										<Button variant="contained" onClick={save} disabled={busy}>
											{busy ? "Saving…" : "Save"}
										</Button>
									)}
								</Stack>
							</CardContent>
						</Card>
					)}
				</Stack>
			</Container>
		</ProtectedPage>
	);
}
