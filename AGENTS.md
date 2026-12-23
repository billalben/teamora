# AGENTS.md

## Quick commands

```bash
pnpm dev          # start dev server
pnpm build        # production build (also typechecks)
pnpm lint         # eslint
pnpm test         # vitest (needs db:up); add --project unit|server|realtime for one
pnpm typecheck    # generate route types, then tsc --noEmit
pnpm db:up        # start local Postgres (docker compose)
pnpm db:down      # stop local Postgres
pnpm db:seed      # local account with the sample workspace
pnpm format       # prettier on all files
pnpm knip         # dead-code / unused-dependency check
pnpm knip:md      # knip output to markdown
```

- **Tests** (Vitest, in `tests/`): `unit`, `server` and `realtime` projects. `server` uses real procedures and sessions against a local `teamora_test` database, so run `pnpm db:up` first. Any new procedure that touches a channel needs a permission test in `tests/server/access.test.ts`.

## Package manager

Always use **pnpm**. The lockfile is `pnpm-lock.yaml`.

## Architecture

### Folder layout

- `app/` — routes, layouts and API handlers only. Keep pages thin; UI belongs in `features/`.
- `features/<name>/` — `ai`, `auth`, `channel`, `marketing`, `message`, `realtime`, `search`, `thread`, `unread`, `workspace`. Each holds its own `components/`, `hooks/`, `providers/` and `lib/` as needed.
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
- Demo guests are Better Auth anonymous users (`user.isGuest`), created only by `demo.start`. Sample content is in `server/demo/content.ts` and also powers `pnpm db:seed`, which refuses non-local databases. Deleting guests goes through `server/services/guests.ts`, so their files are deleted too.
- Channel access always goes through `server/services/channel-access.ts`.
- The people named in a message come from its author. `MessageMention` rows are only created for people who can open the channel.

### Generated code

- **Prisma client** outputs to `lib/generated/prisma/` (not `node_modules/.prisma/client`). Imported as `@/lib/generated/prisma/client` in `server/prisma.ts`.
- `prisma.config.ts` loads `.env.local` before `.env`. Check which database `DATABASE_URL` points at before running a migration.
- Run `npx prisma generate` to regenerate after schema changes, then `npx prisma migrate dev` for migrations.

### Database

PostgreSQL via `@prisma/adapter-pg` with `DATABASE_URL` from env. No connection pooling library — uses the `pg` driver directly through Prisma's adapter.

### Search

- Always write a message's content with `toContentColumns` (`server/services/messages.ts`), so `searchWords` stays in step.
- The full-text index on `searchWords` exists only in the `search_and_pins` migration, because Prisma can't describe it. Don't let a new migration drop it.
- Search filters by `accessibleChannels` before it looks at messages.

### AI

Treat what a model writes as untrusted. Render it with `SummaryText`, which loads no images, and build links from our own IDs (`features/ai/lib/citations.ts`).

### File uploads

UploadThing handles file uploads. The router is defined in `app/api/uploadthing/core.ts`. The `utapi` instance (`server/uploadthing.ts`) is used for server-side operations like deletion. `/api/uploadthing` is excluded from the proxy's bot detection.

An `Attachment` row records who uploaded each file. Messages reference attachments by ID, never by URL.

### Realtime

`realtime/index.ts` is a Cloudflare Worker with one Durable Object room per workspace and per channel.

- Clients only listen, through `features/realtime/hooks/use-realtime-room.ts`. Never send events from the client. Typing is the only exception (`typingMessageSchema`): the Worker takes the user from the token.
- Procedures publish with `notifyRoom` (`server/services/realtime.ts`) after the database write. When a change takes access away from someone, pass `disconnect` too.
- The workspace room holds everyone. For anything about a single channel, pass `recipients` (see `listChannelAudience`), so private channels stay private.
- Room tokens live in `lib/realtime/token.ts`. `REALTIME_SECRET` must match in the app and the Worker.
- Event and command types are in `schemas/realtime.ts`, shared by the app, the client and the Worker.

### Landing page

- It lives in `features/marketing/` and claims only what the app does. No invented customers, quotes or numbers.
- Screenshots in `public/screenshots/` show the real app with the demo content, in light and dark. Retake them when the interface changes noticeably.
- `Screenshot` picks the image for the theme. The social image is `app/opengraph-image.png`.
- The README explains the design decisions. Update it when one changes.

### TanStack Query

Custom query client (`lib/query/client.ts`) uses oRPC's `StandardRPCJsonSerializer` for proper serialization of BigInt, Map, Set, etc. Server-side hydration uses the cached `getQueryClient` from `lib/query/hydration.tsx`.

### Messages on the client

- Changes to an existing message (edit, delete, react) go through `useOptimisticMessage`. It rolls back only that message on failure.
- Unread counts come from `channel.unread.list`. Change them on the client only through `lib/query/unread-cache.ts`.
- `useReadPosition` marks a channel as read while its end is on screen. Thread replies never count as unread, but mentions in them do.
- Unsent messages live in the outbox (`lib/query/outbox.ts`), not in the message cache. A failed one stays in the list until it is retried, edited or discarded.
- Pinned messages come from `message.pin.list`. Call `refreshPins` when a message changes.
- Drafts are stored per user and conversation in `features/message/lib/drafts.ts`.
- The open thread and linked message are URL parameters (`?thread=`, `?message=`). Use `useThread` and `messagePath`, never local state.

## Git conventions

- **Commit messages**: conventional commits enforced via `commitlint` (husky `commit-msg` hook).
- **Pre-commit**: `lint-staged` runs `eslint` on `.ts/.tsx/.js/.jsx` files and `prettier --write` on a broader set of file types.
- **Prettier**: double quotes (`singleQuote: false`), semicolons, `printWidth: 120`, `trailingComma: "es5"`.

## UI

shadcn/ui (New York style) with `components.json`. Components live in `components/ui/`. The `@/*` alias maps to the project root.

- Colours come from the tokens in `app/globals.css`, defined for light and dark. Don't use raw palette classes, except in `lib/identity-color.ts`.
- Icon-only buttons use `components/icon-button.tsx`, which gives them a name and a tooltip.
