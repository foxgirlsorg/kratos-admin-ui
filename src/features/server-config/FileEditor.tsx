"use client";

import { Alert, Button, MenuItem, Stack, TextField } from "@mui/material";
import { useEffect, useState } from "react";
import { call } from "@/features/roles/api";
import { type SaveResult, savedMessage } from "./saved-message";

type File = { name: string; content: string };

export function FileEditor() {
	const [files, setFiles] = useState<File[]>([]);
	const [name, setName] = useState("");
	const [content, setContent] = useState("");
	const [message, setMessage] = useState<{ severity: "success" | "error"; text: string } | null>(null);

	useEffect(() => {
		call<{ files: File[] }>("/api/server-config/files").then(
			(data) => {
				setFiles(data.files);
				setName(data.files[0]?.name ?? "");
				setContent(data.files[0]?.content ?? "");
			},
			(error: Error) => setMessage({ severity: "error", text: error.message }),
		);
	}, []);

	const open = (next: string) => {
		setName(next);
		setContent(files.find((file) => file.name === next)?.content ?? "");
		setMessage(null);
	};
	const save = () =>
		call<SaveResult>("/api/server-config/files", "PUT", { name, content }).then(
			(result) => {
				setFiles((list) => list.map((file) => (file.name === name ? { name, content } : file)));
				setMessage(savedMessage(result));
			},
			(error: Error) => setMessage({ severity: "error", text: error.message }),
		);

	return (
		<Stack spacing={2}>
			{message && <Alert severity={message.severity}>{message.text}</Alert>}
			<TextField select size="small" label="File" value={name} onChange={(e) => open(e.target.value)}>
				{files.map((file) => (
					<MenuItem key={file.name} value={file.name}>
						{file.name}
					</MenuItem>
				))}
			</TextField>
			<TextField
				multiline
				minRows={16}
				maxRows={32}
				value={content}
				onChange={(e) => setContent(e.target.value)}
				slotProps={{ htmlInput: { style: { fontFamily: "monospace", fontSize: 13 }, "aria-label": "File contents" } }}
			/>
			<Button variant="contained" onClick={save} disabled={!name}>
				Save file
			</Button>
		</Stack>
	);
}
