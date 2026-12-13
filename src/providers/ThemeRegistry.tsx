"use client";

import type {} from "@mui/x-data-grid/themeAugmentation";
import CssBaseline from "@mui/material/CssBaseline";
import { createTheme, ThemeProvider } from "@mui/material/styles";
import { Inter } from "next/font/google";
import { useState } from "react";
import { tokens as t } from "@/theme";

const inter = Inter({ subsets: ["latin"], display: "swap" });

const flat = { backgroundImage: "none", boxShadow: "none" };

export default function ThemeRegistry({ children, accent, onAccent }: { children: React.ReactNode; accent: string; onAccent: string }) {
	const [theme] = useState(() =>
		createTheme({
			palette: {
				mode: "dark",
				primary: { main: accent, contrastText: onAccent },
				secondary: { main: t.muted, contrastText: t.ground },
				success: { main: t.positive },
				error: { main: t.negative },
				warning: { main: t.warning },
				info: { main: t.muted },
				background: { default: t.ground, paper: t.surface },
				text: { primary: t.text, secondary: t.muted, disabled: t.faint },
				divider: t.border,
			},
			shape: { borderRadius: 6 },
			typography: {
				fontFamily: inter.style.fontFamily,
				fontSize: 14,
				h4: { fontSize: "1.5rem", fontWeight: 600 },
				h5: { fontSize: "1.25rem", fontWeight: 600 },
				h6: { fontSize: "1rem", fontWeight: 600 },
				button: { textTransform: "none", fontWeight: 500 },
				overline: { textTransform: "none", letterSpacing: 0 },
			},
			components: {
				MuiCssBaseline: { styleOverrides: { body: { scrollbarColor: `${t.control} ${t.ground}`, fontVariantNumeric: "tabular-nums" } } },
				MuiPaper: { styleOverrides: { root: flat, rounded: { borderRadius: 10 } } },
				MuiCard: { defaultProps: { elevation: 0 }, styleOverrides: { root: { borderRadius: 10 } } },
				MuiButton: { defaultProps: { disableElevation: true }, styleOverrides: { root: { minHeight: 36 } } },
				MuiButtonBase: {
					defaultProps: { disableRipple: true },
					styleOverrides: { root: { "&.Mui-focusVisible": { outline: `2px solid ${accent}`, outlineOffset: 2 } } },
				},
				MuiOutlinedInput: {
					styleOverrides: {
						root: {
							"& .MuiOutlinedInput-notchedOutline": { borderColor: t.control },
							"&:hover .MuiOutlinedInput-notchedOutline": { borderColor: t.faint },
						},
					},
				},
				MuiListItemButton: { styleOverrides: { root: { "&.Mui-selected .MuiListItemIcon-root": { color: accent } } } },
				MuiLink: { styleOverrides: { root: { color: accent } } },
				MuiChip: { styleOverrides: { root: { borderRadius: 4, fontWeight: 500 } } },
				MuiTableCell: {
					styleOverrides: {
						root: { borderColor: t.border, verticalAlign: "middle" },
						head: { color: t.faint, fontSize: "0.75rem", fontWeight: 500 },
					},
				},
				MuiDialog: { styleOverrides: { paper: { border: `1px solid ${t.border}`, boxShadow: "0 12px 32px rgb(0 0 0 / 0.5)" } } },
				MuiMenu: { styleOverrides: { paper: { backgroundColor: t.raised, boxShadow: "0 8px 24px rgb(0 0 0 / 0.5)" } } },
				MuiTooltip: { styleOverrides: { tooltip: { backgroundColor: t.raised, color: t.text, fontSize: "0.8125rem" }, arrow: { color: t.raised } } },
				MuiAlert: { styleOverrides: { root: { borderRadius: 8 } } },
				MuiDataGrid: {
					styleOverrides: {
						root: {
							border: "none",
							"--DataGrid-containerBackground": t.surface,
							"--DataGrid-rowBorderColor": t.border,
							"& .MuiDataGrid-columnHeaderTitle": { color: t.faint, fontSize: "0.75rem", fontWeight: 500 },
							"& .MuiDataGrid-columnSeparator": { display: "none" },
							"& a": { color: accent },
							// one- and two-line cells line up on the same middle
							"& .MuiDataGrid-cell": { display: "flex", alignItems: "center" },
							"& .MuiDataGrid-row:hover": { backgroundColor: t.raised, cursor: "pointer" },
						},
					},
				},
			},
		}),
	);

	return (
		<ThemeProvider theme={theme}>
			<CssBaseline />
			{children}
		</ThemeProvider>
	);
}
