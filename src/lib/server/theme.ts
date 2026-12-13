import { existsSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { DEFAULT_STYLESHEET } from "./sign-in-style";
import { dataPath, readJson, writeData } from "./store";

export interface Theme {
	name: string;
	heading: string;
	accent: string;
	canvas: string;
	card: string;
	text: string;
	overlay: number;
	customCss: string;
}

export const DEFAULT_THEME: Theme = {
	name: "SSO",
	heading: "",
	accent: "#f08a3e",
	canvas: "#0a0a0a",
	card: "#171717",
	text: "#fafafa",
	overlay: 0.72,
	customCss: "",
};

export const readTheme = (): Theme => ({ ...DEFAULT_THEME, ...readJson<Partial<Theme>>("theme.json", {}) });

const COLOR = /^#[0-9a-fA-F]{6}$/;

export function cleanTheme(input: Partial<Theme>): Theme {
	const color = (value: unknown, fallback: string) => (typeof value === "string" && COLOR.test(value) ? value : fallback);
	const overlay = Number(input.overlay);
	return {
		name:
			String(input.name || "")
				.trim()
				.slice(0, 40) || DEFAULT_THEME.name,
		heading: String(input.heading || "").slice(0, 80),
		accent: color(input.accent, DEFAULT_THEME.accent),
		canvas: color(input.canvas, DEFAULT_THEME.canvas),
		card: color(input.card, DEFAULT_THEME.card),
		text: color(input.text, DEFAULT_THEME.text),
		overlay: Number.isFinite(overlay) ? Math.min(1, Math.max(0, overlay)) : DEFAULT_THEME.overlay,
		customCss: String(input.customCss || "").slice(0, 50_000),
	};
}

/** The stylesheet under the panel's choices: the saved one, or the default shipped with the panel. */
export function readStylesheet(): string {
	try {
		return readFileSync(dataPath("base.css"), "utf8");
	} catch {
		return DEFAULT_STYLESHEET;
	}
}

/** Saving the default keeps no copy, so later versions of it still apply. */
export function writeStylesheet(css: string) {
	const clean = css.replace(/\r\n/g, "\n").slice(0, 100_000);
	if (!clean.trim() || clean.trim() === DEFAULT_STYLESHEET.trim()) rmSync(dataPath("base.css"), { force: true });
	else writeData("base.css", clean);
}

const rgba = (hex: string, alpha: number) => `rgb(${[1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16)).join(" ")} / ${alpha})`;

/** Black or white, whichever reads better on the colour. */
export function textOn(hex: string): string {
	const [r, g, b] = [1, 3, 5]
		.map((i) => Number.parseInt(hex.slice(i, i + 2), 16) / 255)
		.map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
	return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.18 ? "#14100c" : "#ffffff";
}

/** Rules for the uploaded pictures; without an upload the page is plain and the card has no logo gap. */
function pictures(shade: string, canvas: string): string {
	const background = existsSync(dataPath("branding", "background.webp"))
		? `/* Sized to the largest viewport, so the picture holds still while a phone's address bar slides. */
body::before { content: ""; position: fixed; top: 0; left: 0; right: 0; height: 100vh; height: 100lvh; z-index: -1; pointer-events: none; background: linear-gradient(${shade}, ${shade}), ${canvas} url(/branding/background.webp) center / cover no-repeat; }`
		: "";
	const logo = existsSync(dataPath("branding", "logo-dark.png")) ? "" : `[data-testid$="-auth-card"] h2::before { display: none; }`;
	return `${background}\n${logo}`;
}

/** Uploaded provider icons replace the stock glyphs on the sign-in and account buttons. */
function providerIcons(): string {
	let ids: string[] = [];
	try {
		ids = readdirSync(dataPath("branding", "providers")).filter((id) => /^[\w-]+$/.test(id));
	} catch {
		return "";
	}
	return ids
		.map((id) => {
			const icon = ["provider", "link", "unlink"]
				.map(
					(action) => `.auth-container button[name="${action}"][value="${id}"] i:first-child, button[name="${action}"][value="${id}"] i:first-child`,
				)
				.join(", ");
			const glyph = ["provider", "link", "unlink"].map((action) => `button[name="${action}"][value="${id}"] i:first-child::before`).join(", ");
			return `${icon} { display: inline-block; width: 1.125rem !important; height: 1.125rem; background: url(/branding/providers/${id}) center / contain no-repeat !important; }\n${glyph} { visibility: hidden; }`;
		})
		.join("\n");
}

/** The stylesheet the sign-in pages load: the deployment's base file, then these choices, then custom CSS. */
export function renderTheme(theme: Theme): string {
	const shade = rgba(theme.canvas, theme.overlay);
	const heading = theme.heading
		? `.auth-container h2 { font-size: 0 !important; }\n.auth-container h2::after { content: ${JSON.stringify(theme.heading).replace(/</g, "\\3c ")}; font-size: 1.25rem; }`
		: "";
	return `${readStylesheet()}
:root, body {
  --ory-theme-accent-def: ${theme.accent};
  --ory-theme-accent-emphasis: ${theme.accent};
  --ory-theme-foreground-on-accent: ${textOn(theme.accent)};
  --ory-theme-background-canvas: ${theme.canvas};
  --ory-theme-background-surface: ${theme.card};
  --ory-theme-foreground-def: ${theme.text};
  --ory-theme-text-def: ${theme.text};
}
body { background: ${theme.canvas}; color: ${theme.text}; }
${pictures(shade, theme.canvas)}
[data-testid$="-auth-card"], .auth-container [class*="ory_elements__card__1t5ly150"] { background: ${theme.card} !important; }
.auth-container button[name="method"] { background: ${theme.accent} !important; color: ${textOn(theme.accent)} !important; }
.app-container button[name="method"] { background: ${theme.accent} !important; color: ${textOn(theme.accent)} !important; }
.app-container button:focus-visible { outline: 2px solid ${theme.accent} !important; }
/* An outline around a field is cut off by its wrapper, so the field's own border lights up. */
.app-container input:not([type="checkbox"]):focus-visible { outline: none !important; border-color: ${theme.accent} !important; }
.app-container .content a, .auth-container a, [data-testid="forgot-password-link"]:hover { color: ${theme.accent}; }
.auth-container button:focus-visible { outline: 2px solid ${theme.accent} !important; outline-offset: 2px; }
/* An outline around a field is cut off by its wrapper, so the field's own border lights up. */
.auth-container input:not([type="checkbox"]):focus-visible { outline: none !important; border-color: ${theme.accent} !important; }
.auth-container h2 { color: ${theme.text} !important; }
${providerIcons()}
${heading}
${theme.customCss}
`;
}
