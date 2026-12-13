"use client";

import { ExpandMore, RestartAlt } from "@mui/icons-material";
import {
	Accordion,
	AccordionDetails,
	AccordionSummary,
	Box,
	IconButton,
	MenuItem,
	Stack,
	TextField,
	Tooltip,
	Typography,
} from "@mui/material";
import { useMemo, useState } from "react";

type Json = any;

interface Node {
	path: string[];
	schema: Json;
	children?: Node[];
}

/** Follows local references and folds `allOf`, so a node shows everything it accepts. */
function expand(root: Json, schema: Json, seen: Set<string> = new Set()): Json {
	if (!schema || typeof schema !== "object") return {};
	if (typeof schema.$ref === "string") {
		if (!schema.$ref.startsWith("#/") || seen.has(schema.$ref)) return {};
		const target = schema.$ref.slice(2).split("/").reduce((node: Json, key: string) => node?.[key], root);
		return expand(root, target, new Set([...seen, schema.$ref]));
	}
	if (!schema.allOf) return schema;
	const { allOf, ...rest } = schema;
	return allOf.reduce((merged: Json, part: Json) => {
		const next = expand(root, part, seen);
		return { ...merged, ...next, properties: { ...merged.properties, ...next.properties } };
	}, rest);
}

function build(root: Json, schema: Json, path: string[]): Node {
	const node = expand(root, schema);
	const properties = node.properties && Object.keys(node.properties).length ? node.properties : null;
	return {
		path,
		schema: node,
		children:
			properties && path.length < 12
				? Object.entries(properties).map(([key, child]) => build(root, child, [...path, key]))
				: undefined,
	};
}

const leaves = (node: Node): Node[] => (node.children ? node.children.flatMap(leaves) : [node]);
const valueAt = (object: Json, path: string[]) => path.reduce((node, key) => node?.[key], object);
const plain = (text?: string) => (text || "").replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/[`*]/g, "");

interface Props {
	schema: Json;
	value: Json;
	locked: string[];
	onChange: (path: string[], value: unknown) => void;
}

function JsonField({ node, value, disabled, onChange }: { node: Node; value: Json; disabled: boolean; onChange: Props["onChange"] }) {
	const [text, setText] = useState(value === undefined ? "" : JSON.stringify(value, null, 2));
	const [error, setError] = useState("");
	return (
		<TextField
			fullWidth
			multiline
			maxRows={20}
			size="small"
			label={`${node.path.join(".")} (JSON)`}
			disabled={disabled}
			value={text}
			error={!!error}
			helperText={error || plain(node.schema.description)}
			slotProps={{ htmlInput: { style: { fontFamily: "monospace", fontSize: 13 } } }}
			onChange={(event) => {
				setText(event.target.value);
				if (!event.target.value.trim()) {
					setError("");
					onChange(node.path, undefined);
					return;
				}
				try {
					onChange(node.path, JSON.parse(event.target.value));
					setError("");
				} catch {
					setError("Not valid JSON yet; this change is not applied.");
				}
			}}
		/>
	);
}

function Leaf({ node, value: config, locked, onChange }: { node: Node } & Omit<Props, "schema">) {
	const path = node.path.join(".");
	const value = valueAt(config, node.path);
	const disabled = locked.some((entry) => path === entry || path.startsWith(`${entry}.`));
	const { type, enum: options } = node.schema;
	const help = [plain(node.schema.description), disabled ? "Locked by the panel." : ""].filter(Boolean).join(" ");
	const unset = node.schema.default === undefined ? "Not set" : `Not set (default: ${JSON.stringify(node.schema.default)})`;

	const choices = type === "boolean" ? [true, false] : options;
	const simple = !!choices || type === "string" || type === "integer" || type === "number";

	return (
		<Stack direction="row" alignItems="flex-start" gap={1}>
			<Box sx={{ flexGrow: 1 }}>
				{!simple ? (
					<JsonField key={value === undefined ? "unset" : "set"} node={node} value={value} disabled={disabled} onChange={onChange} />
				) : (
					<TextField
						fullWidth
						size="small"
						select={!!choices}
						type={type === "integer" || type === "number" ? "number" : "text"}
						label={path}
						disabled={disabled}
						value={value === undefined ? "" : choices ? JSON.stringify(value) : value}
						helperText={help}
						placeholder={unset}
						slotProps={{ inputLabel: { shrink: true }, select: { displayEmpty: true } }}
						onChange={(event) => {
							const text = event.target.value;
							if (text === "") onChange(node.path, undefined);
							else if (choices) onChange(node.path, JSON.parse(text));
							else onChange(node.path, type === "string" ? text : Number(text));
						}}
					>
						{choices && [
							<MenuItem key="unset" value="">
								{unset}
							</MenuItem>,
							...choices.map((option: unknown) => (
								<MenuItem key={JSON.stringify(option)} value={JSON.stringify(option)}>
									{String(option)}
								</MenuItem>
							)),
						]}
					</TextField>
				)}
			</Box>
			<Tooltip title="Remove, so the default applies">
				<span>
					<IconButton
						size="small"
						aria-label={`Reset ${path}`}
						disabled={disabled || value === undefined}
						onClick={() => onChange(node.path, undefined)}
					>
						<RestartAlt fontSize="small" />
					</IconButton>
				</span>
			</Tooltip>
		</Stack>
	);
}

function Section({ node, ...props }: { node: Node } & Omit<Props, "schema">) {
	const [open, setOpen] = useState(false);
	if (!node.children) return <Leaf node={node} {...props} />;
	const set = valueAt(props.value, node.path) !== undefined;
	return (
		<Accordion variant="outlined" disableGutters expanded={open} onChange={(_, next) => setOpen(next)}>
			<AccordionSummary expandIcon={<ExpandMore />}>
				<Typography sx={{ fontWeight: set ? 600 : 400 }}>{node.path[node.path.length - 1]}</Typography>
			</AccordionSummary>
			{open && (
				<AccordionDetails>
					<Stack spacing={1.5}>
						{node.children.map((child) => (
							<Section key={child.path.join(".")} node={child} {...props} />
						))}
					</Stack>
				</AccordionDetails>
			)}
		</Accordion>
	);
}

/** Every setting the service's own schema accepts. */
export function SchemaForm({ schema, ...props }: Props) {
	const [search, setSearch] = useState("");
	const tree = useMemo(() => build(schema, schema, []), [schema]);
	const all = useMemo(() => leaves(tree), [tree]);
	const query = search.trim().toLowerCase();
	const found = query ? all.filter((node) => node.path.join(".").toLowerCase().includes(query)).slice(0, 60) : null;

	return (
		<Stack spacing={1.5}>
			<TextField size="small" label={`Search ${all.length} settings`} value={search} onChange={(e) => setSearch(e.target.value)} />
			{found
				? found.map((node) => <Leaf key={node.path.join(".")} node={node} {...props} />)
				: tree.children?.map((child) => <Section key={child.path.join(".")} node={child} {...props} />)}
		</Stack>
	);
}
