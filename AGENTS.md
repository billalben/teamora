# AGENTS.md

## Quick commands

```bash
pnpm dev          # start dev server
pnpm build        # production build (also typechecks)
pnpm lint         # eslint
pnpm typecheck    # generate route types, then tsc --noEmit
pnpm db:up        # start local Postgres (docker compose)
pnpm db:down      # stop local Postgres
pnpm format       # prettier on all files
pnpm knip         # dead-code / unused-dependency check
pnpm knip:md      # knip output to markdown
```

- **No test suite.** There are no test files, no Jest/Vitest config, and no `test` script in this repo.

## Package manager

Always use **pnpm**. The lockfile is `pnpm-lock.yaml`.

## Architecture

### Folder layout

- `app/` — routes, layouts and API handlers only. Keep pages thin; UI belongs in `features/`.
- `features/<name>/` — `ai`, `auth`, `channel`, `marketing`, `message`, `thread`, `workspace`. Each holds its own `components/`, `hooks/`, `providers/` and `lib/` as needed.
- `server/` — oRPC `router/`, `middlewares/`, `services/`, and server-only clients (Prisma, Arcjet, UploadThing).
- `schemas/` — Zod schemas shared by the client, the server and the realtime worker.
- `components/` — `ui/` (shadcn) and components shared across features.
- `lib/` — framework-neutral helpers, query cache, rich-text conversion.
- `realtime/` — Cloudflare Worker.

File names are kebab-case everywhere.

### oRPC API layer (not REST or tRPC)

All backend procedures live under `server/router/`. The router tree is composed in `server/router/index.ts` and served via the catch-all handler at `app/rpc/[[...rest]]/route.ts`.

- **Server-side client**: initialized in `server/orpc.ts` (imported by `instrumentation.ts` and `app/layout.tsx` for pre-rendering). Provides a global `$client` for SSR fetching.
- **Client-side client**: `lib/orpc.ts` creates an oRPC link to `/rpc` (browser only) and exports `orpc` (TanStack Query utils) for use in components.
- **Middlewares**: defined in `server/middlewares/` using `os` from `@orpc/server`. The `base` middleware defines standard error types. Auth (`auth.ts`) validates the session; workspace (`workspace.ts`) checks membership and role for the `workspaceId` in the input; `security.ts` holds the Arcjet presets (standard, read, write, heavy write, AI).

### Auth (Better Auth)

Users, sessions and organizations live in our own database. **Organizations are workspaces**: the workspace ID is the organization ID, and it comes from the URL.

- `server/auth.ts` configures Better Auth (email and password, `organization` plugin). Keep `nextCookies` last in the plugin list.
- `server/session.ts` exports `getCurrentUser`; use it in layouts and pages. `lib/auth-client.ts` is the browser client.
- `proxy.ts` runs Arcjet bot detection and redirects visitors without a session cookie. It does not validate the session: layouts and procedures do.
- Organization endpoints under `/api/auth/organization` are blocked. Use the `workspace` procedures, which apply our own rules and limits.
- Channel access always goes through `server/services/channel-access.ts`.

### Generated code

- **Prisma client** outputs to `lib/generated/prisma/` (not `node_modules/.prisma/client`). Imported as `@/lib/generated/prisma/client` in `server/prisma.ts`.
- `prisma.config.ts` loads `.env.local` before `.env`. Check which database `DATABASE_URL` points at before running a migration.
- Run `npx prisma generate` to regenerate after schema changes, then `npx prisma migrate dev` for migrations.

### Database

PostgreSQL via `@prisma/adapter-pg` with `DATABASE_URL` from env. No connection pooling library — uses the `pg` driver directly through Prisma's adapter.

### File uploads

UploadThing handles file uploads. The router is defined in `app/api/uploadthing/core.ts`. The `utapi` instance (`server/uploadthing.ts`) is used for server-side operations like deletion. `/api/uploadthing` is excluded from the proxy's bot detection.

### TanStack Query

Custom query client (`lib/query/client.ts`) uses oRPC's `StandardRPCJsonSerializer` for proper serialization of BigInt, Map, Set, etc. Server-side hydration uses the cached `getQueryClient` from `lib/query/hydration.tsx`.

## Git conventions

- **Commit messages**: conventional commits enforced via `commitlint` (husky `commit-msg` hook).
- **Pre-commit**: `lint-staged` runs `eslint` on `.ts/.tsx/.js/.jsx` files and `prettier --write` on a broader set of file types.
- **Prettier**: double quotes (`singleQuote: false`), semicolons, `printWidth: 120`, `trailingComma: "es5"`.

## UI

shadcn/ui (New York style) with `components.json`. Components live in `components/ui/`. The `@/*` alias maps to the project root.
