# opngw platform console

The private console for operators of the installation (ADR-0017): initial setup, organizations and
tenants, nodes, certificate authority (incl. offline root), platform admins and the platform
identity provider. It talks only to the **platform listener** of opngw-control (`[platform]`), which
should be reachable through a private network only (e.g. Netbird) – deploy this app the same way.
Everything inside a tenant is done in the tenant console ([opngw-console](https://github.com/benouarets-dev/opngw-console)).

Next.js 16 (App Router) with shadcn/ui (`base-nova`, Base UI) and Tailwind CSS v4. Read
`node_modules/next/dist/docs/` before changing code – Next 16 has breaking changes (see `AGENTS.md`).

## Architecture (server-first, ADR-0009)

- Pages are **Server Components** that load data from `opngw-control` on the console server
  (`lib/control.ts`, `server-only`). The browser never calls the management API.
- Every change is a **Server Action** (`app/**/actions.ts`) used through `components/action-form.tsx`
  (`useActionState`: pending state, error message, one-time secrets, works without JavaScript).
- Client components only where the browser is required: passkey ceremonies
  (`components/passkey-form.tsx`, `lib/webauthn.ts`), sidebar/menus, theme.
- The session cookie is relayed as `__Host-opngw_platform_session` (HTTPS) or
  `opngw_platform_session` (http://localhost), so both consoles can run on one host.
- Only platform admins can sign in; bound admins use the platform IdP, `/login/passkey` is the
  break-glass passkey fallback.
- No `useEffect`: browser state via `useSyncExternalStore`, imperative setup via ref callbacks.
- i18n (DE/EN): `lib/i18n` – locale from the `opngw_locale` cookie or `Accept-Language`.
- `proxy.ts` sets a strict Content Security Policy with a per-request nonce.

## Development

```bash
# opngw-control on 127.0.0.1:8080 (see deploy/config/control.example.toml)
cargo run -p opngw-control -- --config deploy/config/control.example.toml --pretty

# platform console on http://localhost:3001
pnpm install
pnpm dev
```

| Variable | Default | Meaning |
|---|---|---|
| `OPNGW_CONTROL_URL` | `http://127.0.0.1:8081` | platform API of opngw-control (`[platform]`, server side only) |
| `OPNGW_PUBLIC_ORIGIN` | `http://localhost:3001` | console origin; must equal `platform.public_origin` of opngw-control |

On first start, open this console and use the setup token from the opngw-control log.

## Part of opngw

This app talks to the control plane of [opngw](https://github.com/benouarets-dev/opngw) over its
management API; ADRs referenced here are in that repository (`docs/adr/`). The installation
builds its image from a tagged release of this repository (`Dockerfile`).

```sh
scripts/check.sh   # format, lint, typecheck, build, secret scan
```

## License

[AGPL-3.0-only](LICENSE)
