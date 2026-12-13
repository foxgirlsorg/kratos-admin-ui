/** The sign-in pages' default stylesheet. The panel can replace it; colours and pictures are added on top. */
export const DEFAULT_STYLESHEET = String.raw`/* Tinyauth-style, dark-only theme over the Ory self-service UI */
:root, body {
  --ory-theme-accent-def: #e5e5e5;
  --ory-theme-accent-emphasis: #ffffff;
  --ory-theme-accent-muted: #a3a3a3;
  --ory-theme-accent-subtle: #262626;
  --ory-theme-accent-disabled: #525252;
  --ory-theme-background-canvas: #0a0a0a;
  --ory-theme-background-surface: #171717;
  --ory-theme-background-subtle: #262626;
  --ory-theme-input-background: #202020;
  --ory-theme-input-text: #fafafa;
  --ory-theme-border-def: #2e2e2e;
  --ory-theme-foreground-def: #fafafa;
  --ory-theme-foreground-muted: #a3a3a3;
  --ory-theme-foreground-subtle: #a3a3a3;
  --ory-theme-foreground-disabled: #737373;
  --ory-theme-foreground-on-accent: #171717;
  --ory-theme-text-def: #fafafa;
  --ory-theme-text-disabled: #737373;
  color-scheme: dark;
}

.auth-container { justify-content: center; min-height: 100svh; box-sizing: border-box; padding: 1.5rem 1rem; gap: 0; }
.auth-container > div:first-of-type { width: 100%; max-width: 24rem; }
.ory-branding { display: none !important; }

/* the card */
[data-testid$="-auth-card"], .auth-container [class*="ory_elements__card__1t5ly150"] {
  box-sizing: border-box;
  width: 100%;
  max-width: 24rem;
  padding: 1.5rem !important;
  border: 1px solid var(--ory-theme-border-def) !important;
  border-radius: 0.875rem !important;
  background: #171717 !important;
  box-shadow: 0 1px 3px rgb(0 0 0 / 0.5);
}
.auth-container [class*="grid_gap_32"] { gap: 1rem !important; }
.auth-container [class*="grid_gap_16"] { gap: 0.75rem !important; }
.auth-container [class*="grid_gap_16"]:empty { display: none; }

/* header: logo, title, subtitle */
.auth-container h2 { font-size: 1.25rem !important; font-weight: 600 !important; line-height: 1.5; text-align: center; margin: 0; }
[data-testid$="-auth-card"] h2::before {
  content: "";
  display: block;
  height: 3rem;
  margin-bottom: 0.75rem;
  background: url(/branding/logo-dark.png) center / contain no-repeat;
}
[data-testid$="-auth-card"] [class*="card__1t5ly151"] { text-align: center; color: var(--ory-theme-foreground-muted); font-size: 0.875rem; }

/* separators */
[data-testid$="-auth-card"] hr { display: none; }
[data-testid="login-flow-oidc"] { position: relative; padding-bottom: 2rem; }
[data-testid="login-flow-oidc"]::after {
  content: "Or continue with password";
  position: absolute;
  inset: auto 0 0;
  text-align: center;
  font-size: 0.75rem;
  color: var(--ory-theme-foreground-muted);
  background: linear-gradient(var(--ory-theme-border-def), var(--ory-theme-border-def)) left center / 22% 1px no-repeat,
              linear-gradient(var(--ory-theme-border-def), var(--ory-theme-border-def)) right center / 22% 1px no-repeat;
}

/* buttons */
.auth-container button[type="submit"] {
  box-sizing: border-box;
  height: 2.25rem !important;
  min-height: 0 !important;
  padding: 0 1rem !important;
  border-radius: 0.5rem !important;
  font-size: 0.875rem !important;
  font-weight: 500 !important;
  cursor: pointer;
}
.auth-container button[name="provider"] {
  display: flex !important;
  justify-content: center !important;
  align-items: center;
  gap: 0.5rem;
  border: 1px solid #383838 !important;
  background: #222222 !important;
  color: #fafafa !important;
}
.auth-container button[name="provider"]:hover { background: #2c2c2c !important; }
.auth-container button[name="provider"] i:last-child { display: none; }
.auth-container button[name="method"] { border: 0 !important; background: #e5e5e5 !important; color: #171717 !important; }
.auth-container button[name="method"]:hover { background: #cfcfcf !important; }

/* inputs */
.auth-container label { font-size: 0.875rem; font-weight: 500; }
.auth-container label span { display: none; }
.auth-container input:not([type="hidden"]):not([type="checkbox"]) {
  box-sizing: border-box;
  height: 2.25rem !important;
  min-height: 0 !important;
  padding: 0 0.75rem !important;
  border: 1px solid #383838 !important;
  border-radius: 0.5rem !important;
  background: #202020 !important;
  color: #fafafa !important;
  font-size: 0.875rem !important;
}
.auth-container input:focus-visible,
.auth-container button:focus-visible { outline: 3px solid rgb(163 163 163 / 0.5) !important; outline-offset: 1px; }
.auth-container [class*="input_field__1tgfa2l2"] svg path { fill: #a3a3a3; }
[data-testid="forgot-password-link"] { font-size: 0.875rem; color: var(--ory-theme-foreground-muted) !important; }

/* header colour and provider icons */
.auth-container h2 { color: #fafafa !important; }
.auth-container button[name="provider"] i:first-child { position: static !important; margin: 0 !important; width: 1rem !important; flex: none; }

/* provider buttons: icons in one column, labels on one line start, the pair centred */
.auth-container button[name="provider"] { justify-content: flex-start !important; gap: 0.625rem; padding-left: calc(50% - 5.25rem) !important; }
.auth-container button[name="provider"] i:first-child { box-sizing: border-box; width: 1rem !important; min-width: 0 !important; padding: 0 !important; font-size: 1rem !important; text-align: center; }


/* account, recovery, verification and error pages */
body { font-family: Inter, ui-sans-serif, system-ui, sans-serif; }
.app-container .container { justify-content: center; padding: 2rem 1rem !important; }
.app-container .content { box-sizing: border-box; width: 100%; max-width: 36rem; }
.app-container .content hr { display: none; }
.app-container [class*="size_headline37"] { font-size: 1.5rem !important; font-weight: 600; line-height: 1.3; }
.app-container h2, .app-container h3 { font-size: 1.0625rem !important; font-weight: 600 !important; margin: 0; }
.app-container [class*="grid_gap_32"] { gap: 1rem !important; }
.app-container [class*="grid_gap_16"] { gap: 0.75rem !important; }
.app-container [class*="grid_gap_16"]:empty { display: none; }
.app-container [data-testid$="-settings-card"] { margin: 0; }

/* each group of settings is its own card */
.app-container .content div[id]:has(> [class*="grid_gap_32"]) {
  box-sizing: border-box;
  padding: 1.5rem;
  border: 1px solid var(--ory-theme-border-def);
  border-radius: 0.875rem;
  background: var(--ory-theme-background-surface);
}

.app-container label { font-size: 0.875rem; font-weight: 500; }
.app-container input:not([type="hidden"]):not([type="checkbox"]) {
  box-sizing: border-box;
  height: 2.25rem !important;
  min-height: 0 !important;
  padding: 0 0.75rem !important;
  border: 1px solid #383838 !important;
  border-radius: 0.5rem !important;
  background: #202020 !important;
  font-size: 0.875rem !important;
}
.app-container button[type="submit"], .app-container button[name$="_trigger"], .app-container button[name^="webauthn"], .app-container button[name^="passkey"] {
  box-sizing: border-box;
  height: 2.25rem !important;
  min-height: 0 !important;
  padding: 0 1rem !important;
  border-radius: 0.5rem !important;
  font-size: 0.875rem !important;
  font-weight: 500 !important;
  cursor: pointer;
}
.app-container [class*="input_field__1tgfa2l2"] svg path { fill: #a3a3a3; }
.app-container button[name="method"] { width: auto !important; justify-self: start; border: 0 !important; }
.app-container button[name="provider"], .app-container button[name="link"], .app-container button[name="unlink"] {
  display: flex !important;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  border: 1px solid #383838 !important;
  background: #222222 !important;
  color: #fafafa !important;
}
.app-container button[type="submit"] i:first-child { position: static !important; margin: 0 !important; }
.app-container button[type="submit"] i:last-child:not(:first-child) { display: none; }
.app-container input:focus-visible, .app-container button:focus-visible { outline-offset: 2px; }

/* sidebar: a plain heading, and no "Back" link, which only led to the sign-in page */
.main-nav [class*="color_accentDefault"] { color: var(--ory-theme-foreground-def) !important; font-weight: 600; }
.main-nav li:has(> div > a > .fa-arrow-left) { display: none; }

/* Hydra's own fallback pages are bare HTML */
body > h1, body > ul, body > p { max-width: 32rem; margin-inline: auto; padding-inline: 1rem; font-family: system-ui, sans-serif; }
body > h1 { margin-top: 20vh; font-size: 1.25rem; }
body > ul, body > p { font-size: 0.875rem; line-height: 1.6; overflow-wrap: anywhere; }
body > ul { list-style-position: inside; }
body > p a { color: inherit; }
`;
