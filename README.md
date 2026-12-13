# Kratos Admin UI

An admin panel for [Ory Kratos](https://www.ory.sh/kratos/) and [Ory Hydra](https://www.ory.sh/hydra/).
A fork of [dhia-gharsallaoui/kratos-admin-ui](https://github.com/dhia-gharsallaoui/kratos-admin-ui).

## Access

There is no separate login. You sign in through Kratos, and every request is checked: the account must be
active and hold the admin role in `metadata_admin.roles` (`Admin` unless changed on the Roles page). If the
account has a second factor, it is required. Deleting, deactivating or demoting the last account with that
role is refused.

Give the first account the role with the Kratos admin API:

```bash
curl -X PATCH http://kratos:4434/admin/identities/<id> -H 'Content-Type: application/json' \
  -d '[{"op":"add","path":"/metadata_admin","value":{"roles":["Admin"]}}]'
```

## Features

- Users with pictures and usernames, their sign-in methods and connected accounts, sessions and the email log
- Services (OAuth2 clients) with icon upload and secret regeneration, and OAuth2 tokens
- Roles: a catalog, assignment per user, and the choice of which role opens the panel
- Server settings: common Kratos and Hydra options, social providers, e-mail, every key of both
  configuration schemas, user field (identity schema) and mapper files, and raw JSON
- Appearance: name, accent colour, logo, background, tab icon, sign-in provider icons, stylesheet and custom CSS

## Adding it to an existing Kratos and Hydra

The panel talks to the public and admin APIs, so it works with a running Kratos (and Hydra, if you use it)
without changing them. Three optional pieces need more:

- **Server settings** read and write `kratos/kratos.json` and `hydra/hydra.json`. YAML files are not edited;
  convert them to JSON first.
- **User fields and user types** edit the identity schema files next to `kratos.json` (and add to its `identity.schemas`).
- **Appearance** reaches the sign-in pages only if they link to the panel's stylesheet (below).
- **Profile pictures** show when your identity schema has a `picture`, `avatar` or `avatar_url` trait. With the `account.js` line below, users upload their own on the account page, through
  `/branding/me/picture` on the SSO origin, so they never see the panel's address.

With the panel on the same origin as Kratos, under `/admin`, and the Ory self-service UI behind nginx:

```nginx
location /admin     { proxy_pass http://panel:3000; }
location /branding/ { proxy_pass http://panel:3000/admin/branding/; }
location / {
  proxy_pass http://ui:3000;
  proxy_set_header Accept-Encoding "";
  sub_filter "</head>" '<link rel="stylesheet" href="/branding/theme.css"></head>';
  sub_filter "</body>" '<script src="/branding/account.js"></script></body>';
  sub_filter 'href="favico.png"' 'href="/branding/favicon.ico"';
  sub_filter_once off;
}
```

Keep your existing `/self-service/`, `/sessions/whoami` and `/oauth2/` locations above `location /`.

## Running it

By default the panel is served from the same origin as Kratos' public API, so it receives the session cookie:
build with `BASE_PATH=/admin` and proxy it as above.

To put the panel on its own domain, where the Kratos cookie never arrives, build with an empty `BASE_PATH` and give
it an OAuth2 client, so it signs in through Hydra (which still has Kratos do the signing in):

```bash
hydra create client --endpoint http://hydra:4445 --name "Admin panel" \
  --grant-type authorization_code --response-type code --scope openid --skip-consent \
  --redirect-uri https://panel.example.com/auth/callback \
  --post-logout-callback https://panel.example.com/
```

Put the returned id and secret in `OIDC_CLIENT_ID` and `OIDC_CLIENT_SECRET`, and set `PANEL_URL`.
The sign-in pages keep loading `/branding/` from the SSO origin.

```bash
docker build --build-arg BASE_PATH=/admin -t kratos-admin-ui .
```

| Variable | Meaning |
| --- | --- |
| `PUBLIC_URL` | Address browsers use for Kratos and Hydra, such as `https://auth.example.com` |
| `PANEL_URL` | Address of the panel, when it differs from `PUBLIC_URL` |
| `OIDC_CLIENT_ID`, `OIDC_CLIENT_SECRET` | The panel's own OAuth2 client; without them it reads the Kratos cookie |
| `KRATOS_PUBLIC_URL`, `KRATOS_ADMIN_URL` | Kratos, as the panel reaches it |
| `HYDRA_PUBLIC_URL`, `HYDRA_ADMIN_URL` | Hydra, as the panel reaches it |
| `ADMIN_ROLE` | Role that opens the panel until another is chosen (default `Admin`) |
| `DATA_DIR` | Writable folder for roles, appearance, uploads and configuration backups |
| `ORY_CONFIG_DIR` | Folder with `kratos/kratos.json` and `hydra/hydra.json` |

Server settings need the configuration mounted read-write, as JSON, and the panel running as a user that may
write it. Kratos and Hydra reload most changes by themselves; database, secrets and listener settings are
locked. The appearance settings write `/branding/theme.css`, which the sign-in pages must link to; point their icon
at `/branding/favicon.ico`, which follows the uploaded logo. The panel ships a
default stylesheet for them; editing it under Appearance saves a copy to `DATA_DIR/base.css`, and restoring the default
removes that copy. Pictures (logo, background, tab icon) are only what you upload.

Never expose the Kratos or Hydra admin ports; only the panel needs them.

`deploy/` and `dev/` come from the original project and start its published image, not this fork.

## Technology Stack

- **Framework**: Next.js 16 with App Router
- **UI**: Custom components with MUI v7, MUI X Charts/DataGrid
- **Forms**: React JSON Schema Form (RJSF)
- **State**: Zustand + TanStack Query
- **Language**: TypeScript
- **Styling**: Custom theme system, Tailwind CSS, Emotion
- **APIs**: Ory Kratos Client, Ory Hydra Client

## Project Structure

```
src/
├── app/                 # Next.js App Router pages
│   └── (app)/          # Pages (dashboard, users, roles, server settings, etc.)
├── components/         # Shared UI components
├── features/           # Feature modules (analytics, auth, identities, sessions, oauth2)
├── services/           # API services (Kratos, Hydra)
├── hooks/              # Custom React hooks
├── providers/          # React context providers
└── theme/              # Theme configuration
```

## Development

```bash
npm run dev          # Start development server
npm run build        # Build for production
npm run start        # Start production server
npm run lint         # Run ESLint
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to your branch
5. Open a Pull Request

## License

Apache License 2.0, see [LICENSE](LICENSE).

## Acknowledgments

- [Ory Kratos](https://www.ory.sh/kratos/) - Identity management system
- [dfoxg/kratos-admin-ui](https://github.com/dfoxg/kratos-admin-ui) - Original inspiration
- Built with [Next.js](https://nextjs.org/), [Material-UI](https://mui.com/), and [TanStack Query](https://tanstack.com/query)
