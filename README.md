# Teamora

**The AI-ready home for team communication.**

Teamora is a realtime team chat application where conversations are organized into channels and threads, synced instantly across everyone in the room, and supported by AI that summarizes discussions and sharpens your writing.

**Live demo:** [https://teamora.billalbenz.com](https://teamora.billalbenz.com)

---

## Table of contents

- [What is Teamora?](#what-is-teamora)
- [Features](#features)
- [Tech stack](#tech-stack)
- [Architecture](#architecture)
- [Project structure](#project-structure)
- [Getting started](#getting-started)
- [Environment variables](#environment-variables)
- [Available scripts](#available-scripts)
- [API reference](#api-reference)
- [Data model](#data-model)
- [Security](#security)
- [Engineering highlights](#engineering-highlights)
- [Deployment](#deployment)

---

## What is Teamora?

Team communication tools tend to force a trade-off: either they are simple but lose important context, or they are powerful but slow and overwhelming. Teamora is built around a different idea — keep every conversation in a clear, structured place, and let AI remove the busywork of keeping up with it.

Team members create a **workspace**, organize discussions into **channels**, and break side conversations into **threads**. Everything is **realtime**, so messages, replies, and reactions appear the moment they happen, and **presence** shows who is around. When a thread has grown long, one click produces an **AI summary** of the decisions and next steps. While writing, an **AI assistant** can rewrite a draft into something clearer — without touching links or code blocks.

It is designed for small product and engineering teams who want a focused, fast alternative to heavyweight chat platforms, and it is built as a production-style application with authentication, rate limiting, security, and edge realtime infrastructure.

### At a glance

- One-click demo: every visitor gets a private, pre-filled workspace, without signing up
- Realtime messaging with channels, threads, and emoji reactions
- AI thread summaries and an AI compose assistant, streamed as they are generated
- Live presence so you always know who is online
- Rich text composer with formatting and syntax-highlighted code
- Image sharing with a built-in lightbox
- Multi-tenant workspaces backed by authentication and organization management
- Soft-delete with undo, so an accidental delete is recoverable

---

## Features

### Communication

- **Channels** — organize conversations by team, project, or topic so context never gets lost.
- **Threads & replies** — keep side discussions out of the main channel and follow them through to resolution.
- **Rich composer** — write with formatting, lists, and syntax-highlighted code blocks, powered by a Tiptap editor. Enter sends, Shift+Enter adds a line, images can be pasted or dropped in, and each conversation keeps its own draft.
- **Nothing gets lost** — a message that fails to send stays in the list, ready to retry, edit or discard.
- **Links to messages** — copy a link to any message or reply. The open thread is part of the URL, so refresh and Back work.
- **Keyboard friendly** — the arrow keys move between messages, and Tab reaches each one's actions.
- **Unread messages** — channels with news turn bold and show a count, and a "New" line marks where you left off. Reading to the end clears it in all your tabs.
- **Mentions** — type `@` to name someone who can read the channel. Mentions collect in an inbox that opens the exact message, and the browser tab shows how many are waiting.
- **Search** — finds messages and replies by the start of any word, ignoring case and accents, and can be narrowed to a channel or a person. Results only ever come from channels you can open.
- **Command menu** — `⌘K` or `Ctrl+K` jumps to a channel, person or workspace, searches messages, and runs common actions.
- **Pinned messages** — keep important messages one click away for everyone in the channel.
- **Reactions** — react with emoji for quick, low-noise feedback.
- **Image sharing** — attach screenshots and images and view them full size in a lightbox.
- **Soft-delete & restore** — deleting a message hides it as a tombstone; the author can restore its text, and anyone else can never read the original body.

### Realtime

- Messages, replies, and reactions sync instantly for everyone in a channel.
- Live presence shows who is online and active, and who is typing in a channel or thread.
- Optimistic updates mean your own messages appear immediately — the server never echoes an event back to the sender.
- Built on Cloudflare Durable Objects via PartyKit's `partyserver`, with connection hibernation for efficiency.

### AI

- **Thread summaries** — reads the root message and every reply, then streams back a short summary with decisions and next steps. Summaries are grounded in the thread only, so facts are never invented, and names, ticket IDs, and terminology are preserved.
- **Catch-up** — after five or more new messages, summarizes what you missed in a channel, threads included. Every point links to the messages it comes from.
- **Compose assistant** — rewrites and tightens a draft in place while leaving links and code blocks untouched. Suggestions can be accepted or declined before sending.
- Model-agnostic: powered by any model available through OpenRouter.

### Workspaces & access

- Create workspaces and switch between them instantly; the workspace comes from the URL, so two tabs can show two workspaces.
- Three roles: owner, admin and member. Channels are visible to workspace admins and to the members added to them.
- Invite teammates with a link that only the invited email address can accept.
- Email and password accounts, stored in the app's own database.
- **One-click demo** — creates a temporary guest account and a private copy of a sample workspace. Guests never see each other's data. Signing in or up ends the demo and deletes it; otherwise it expires after 24 hours and is deleted when later demos start.

---

## Tech stack

| Layer          | Technologies                                                                                                |
| -------------- | ----------------------------------------------------------------------------------------------------------- |
| **Framework**  | Next.js 16 (App Router, Turbopack), React 19, TypeScript                                                    |
| **API**        | oRPC (`@orpc/server`, `@orpc/client`), TanStack Query v5, Zod                                               |
| **Database**   | PostgreSQL, Prisma 7, `@prisma/adapter-pg` (`pg` driver)                                                    |
| **Auth**       | Better Auth (email and password, organization plugin for workspaces)                                        |
| **Realtime**   | Cloudflare Workers + Durable Objects, PartyKit / `partyserver`, `partysocket`                               |
| **AI**         | Vercel AI SDK, `@openrouter/ai-sdk-provider`                                                                |
| **Files**      | UploadThing                                                                                                 |
| **Security**   | Arcjet (bot detection, shield, rate limiting)                                                               |
| **UI**         | Tailwind CSS v4, shadcn/ui (New York), Base UI, `motion` animations, `next-themes`, Lucide icons            |
| **Editor**     | Tiptap (StarterKit, code blocks, text alignment, static renderer), `lowlight`, `streamdown` for AI markdown |
| **Tooling**    | ESLint, Prettier, Husky, commitlint (conventional commits), lint-staged, Knip, Wrangler                     |
| **Deployment** | Next.js host + Cloudflare Worker for realtime                                                               |

---

## Architecture

Teamora is a single Next.js application that also owns a type-safe RPC layer, with a separate Cloudflare Worker handling realtime traffic.

```
┌──────────────────────────────────────────────────────────────────────┐
│                              Browser                                 │
│   React 19 components · TanStack Query · partysocket (WebSocket)      │
└───────────────┬──────────────────────────────────┬───────────────────┘
                │ HTTPS /rpc (oRPC)                │ WebSocket
                ▼                                  ▼
┌──────────────────────────────┐      ┌────────────────────────────────┐
│      Next.js 16 (App Router) │      │  Cloudflare Worker             │
│                              │      │  Durable Object: Chat          │
│  proxy.ts                    │      │  · presence tracking           │
│   · Arcjet bot detection     │      │  · event broadcast             │
│   · signed-out redirect      │      │  · connection hibernation      │
│                              │      └────────────────────────────────┘
│  /rpc/[[...rest]]/route.ts   │
│   └── RPCHandler(router)     │
│        ├── auth middleware   │
│        ├── workspace middle. │
│        └── Arcjet middlewares│
│                              │
│  Prisma 7 ──► PostgreSQL     │        AI: OpenRouter (streamed)
└──────────────────────────────┘
```

### Request flow (oRPC)

1. Every backend procedure is defined with `base` in `server/router/` and composed into a single router tree in `server/router/index.ts`.
2. The tree is served over a catch-all handler at `app/rpc/[[...rest]]/route.ts` using oRPC's `RPCHandler`.
3. Procedures are built from middleware chains: **authentication** (`server/middlewares/auth.ts`) → **workspace scoping** (`server/middlewares/workspace.ts`) → **Arcjet security** (`server/middlewares/security.ts`).
4. The browser client (`lib/orpc.ts`) talks to `/rpc` and exposes TanStack Query utilities. During server rendering, a global `$client` (`server/orpc.ts`) provides the same typed client, so components can fetch on both sides with identical types.

### Realtime model

- Each chat room runs in a Cloudflare **Durable Object** (`realtime/index.ts`), giving a single source of truth per room.
- The Worker has no database, so the app decides who may connect. It checks access, then signs a token that is valid for one user, one room and 60 seconds.
- Clients only listen, with one exception: they can say that their user is typing. The room takes the name from the token, limits how often it passes this on, and stores nothing. After saving a change, the app server publishes the event to the room with a shared secret, and skips the browser tab that made the change because it has already applied it.
- Unread counts travel through the workspace room, addressed only to people who can open the channel, so nobody learns about activity in a private channel.
- Losing access closes live connections at once: leaving, being removed, a role change, or a deleted channel or workspace. Every connection is also renewed after 15 minutes, which repeats the access check.
- Clients refetch when they reconnect, so nothing sent in between is lost.
- Connections can **hibernate**, keeping long-lived channels efficient.

### Data & deletion semantics

- Messages support a self-referencing thread relation; replies point at a root message, and replies cannot themselves be threaded.
- Deletion is a soft delete (`deletedAt`). Readers of a deleted message receive a redacted tombstone with content and image removed, so a deleted body is never exposed through any endpoint. Restoring a message clears the tombstone, though the attached image is not recoverable.

---

## Project structure

```
teamora/
├── app/                        # Routes, layouts and API handlers only
│   ├── (marketing)/            # Public marketing site
│   ├── (dashboard)/            # Authenticated app: workspace, channels, chat
│   ├── api/uploadthing/        # UploadThing file router
│   └── rpc/[[...rest]]/        # oRPC catch-all HTTP handler
├── features/                   # UI and client logic, grouped by feature
│   └── ai, auth, channel, marketing, message, thread, unread, workspace
├── server/
│   ├── router/                 # oRPC procedures
│   ├── middlewares/            # Auth, workspace and Arcjet security
│   └── services/               # Server-only domain logic
├── schemas/                    # Zod schemas shared by client, server and worker
├── components/                 # shadcn/ui and shared components
├── hooks/                      # Shared React hooks
├── lib/                        # oRPC client, env, query cache, rich text, helpers
│   └── generated/prisma/       # Generated Prisma client
├── prisma/
│   └── schema.prisma           # Data model
├── realtime/
│   └── index.ts                # Cloudflare Durable Object (PartyKit server)
├── proxy.ts                    # Next.js proxy middleware (Arcjet + signed-out redirect)
├── wrangler.jsonc              # Cloudflare Worker configuration
└── prisma.config.ts
```

---

## Getting started

### Prerequisites

- **Node.js** 20 or newer
- **pnpm** (this project uses pnpm exclusively; the lockfile is `pnpm-lock.yaml`)
- **Docker**, for the local PostgreSQL database (or any PostgreSQL connection string)
- Accounts for the following services:
  - [Arcjet](https://arcjet.com) — bot detection and rate limiting
  - [UploadThing](https://uploadthing.com) — file uploads
  - [OpenRouter](https://openrouter.ai) — AI model access

### Setup

```bash
# 1. Install dependencies
pnpm install

# 2. Configure environment variables
cp .env.example .env.local
# then fill in the values described in the Environment variables section

# 3. Start PostgreSQL and run migrations
pnpm db:up
npx prisma migrate dev
pnpm db:seed   # optional: a local account with the sample workspace; see prisma/seed.ts

# 4. Start the Next.js dev server
pnpm dev
```

The app runs at [http://localhost:3000](http://localhost:3000).

### Realtime server

Realtime runs in a separate Cloudflare Worker. To develop it locally:

```bash
pnpm wrangler:dev      # run the Worker locally (default: http://localhost:8787)
pnpm wrangler:types    # regenerate runtime types after changing wrangler.jsonc
```

Set `NEXT_PUBLIC_PARTYKIT_HOST` to the Worker's address so the client connects to it.

---

## Environment variables

Copy `.env.example` to `.env.local` and provide the following values.

| Variable                    | Scope          | Description                                                               |
| --------------------------- | -------------- | ------------------------------------------------------------------------- |
| `BETTER_AUTH_URL`           | Server         | Public URL of the app                                                     |
| `BETTER_AUTH_SECRET`        | Server         | Random secret that signs sessions: `openssl rand -base64 32`              |
| `ARCJET_KEY`                | Server         | Arcjet API key                                                            |
| `DATABASE_URL`              | Server         | PostgreSQL connection string                                              |
| `REALTIME_SECRET`           | Server, Worker | Random secret shared by the app and the Worker: `openssl rand -base64 32` |
| `UPLOADTHING_TOKEN`         | Server         | UploadThing API token                                                     |
| `LLM_KEY`                   | Server         | OpenRouter API key                                                        |
| `LLM_MODEL`                 | Server         | OpenRouter model ID (`openrouter/free` picks an available free model)     |
| `NEXT_PUBLIC_PARTYKIT_HOST` | Client         | Public host of the realtime Cloudflare Worker                             |

Environment variables are validated at startup with `@t3-oss/env-nextjs` and Zod (`lib/env.ts`), so the app fails fast on misconfiguration.

---

## Available scripts

| Command                       | Description                                               |
| ----------------------------- | --------------------------------------------------------- |
| `pnpm dev`                    | Start the development server with Turbopack               |
| `pnpm build`                  | Production build (also runs TypeScript checks)            |
| `pnpm start`                  | Start the production server                               |
| `pnpm lint`                   | Run ESLint                                                |
| `pnpm test`                   | Run the tests (needs `pnpm db:up`)                        |
| `pnpm format`                 | Format all files with Prettier                            |
| `pnpm typecheck`              | Generate route types and typecheck                        |
| `pnpm db:up` / `pnpm db:down` | Start or stop local Postgres (Docker)                     |
| `pnpm db:seed`                | Create a local account with the sample workspace          |
| `pnpm knip`                   | Detect dead code and unused dependencies                  |
| `pnpm knip:md`                | Write Knip output to `knip-report.md`                     |
| `pnpm wrangler:dev`           | Run the realtime Cloudflare Worker locally                |
| `pnpm wrangler:types`         | Generate Worker runtime types after configuration changes |
| `pnpm wrangler:deploy`        | Deploy the realtime Worker to Cloudflare                  |
| `pnpm wrangler:tail`          | Stream live logs from the deployed Worker                 |

> TypeScript is validated during `pnpm build`. For a standalone type check, run `pnpm typecheck`.

### Tests

Vitest runs three projects: `unit`, `server` (procedures and permissions against a separate local `teamora_test` database, created automatically) and `realtime` (the real Worker, started locally). Run one with `pnpm test --project server`.

---

## API reference

All procedures are defined with oRPC and served from `/rpc`. Every procedure below is type-safe end to end — request and response types are inferred on the client directly from the router.

### Demo

| Procedure    | Method | Path    | Description                                |
| ------------ | ------ | ------- | ------------------------------------------ |
| `demo.start` | POST   | `/demo` | Sign in as a guest with a sample workspace |

### Workspace & members

| Procedure                     | Method | Path                                                 | Description                             |
| ----------------------------- | ------ | ---------------------------------------------------- | --------------------------------------- |
| `workspace.list`              | GET    | `/workspaces`                                        | List the user's workspaces              |
| `workspace.create`            | POST   | `/workspaces`                                        | Create a workspace and become its owner |
| `workspace.update`            | PUT    | `/workspaces/:workspaceId`                           | Rename a workspace                      |
| `workspace.delete`            | DELETE | `/workspaces/:workspaceId`                           | Delete a workspace                      |
| `workspace.member.list`       | GET    | `/workspaces/:workspaceId/members`                   | List members                            |
| `workspace.member.updateRole` | PUT    | `/workspaces/:workspaceId/members/:userId/role`      | Change a member's role                  |
| `workspace.member.remove`     | DELETE | `/workspaces/:workspaceId/members/:userId`           | Remove a member                         |
| `workspace.member.leave`      | POST   | `/workspaces/:workspaceId/leave`                     | Leave a workspace                       |
| `workspace.member.activity`   | GET    | `/workspaces/:workspaceId/activity`                  | Recent joins and departures             |
| `workspace.invitation.list`   | GET    | `/workspaces/:workspaceId/invitations`               | List pending invitations                |
| `workspace.invitation.create` | POST   | `/workspaces/:workspaceId/invitations`               | Invite an email address                 |
| `workspace.invitation.cancel` | DELETE | `/workspaces/:workspaceId/invitations/:invitationId` | Cancel an invitation                    |
| `workspace.invitation.accept` | POST   | `/invitations/:invitationId/accept`                  | Accept an invitation                    |

### Channels

| Procedure               | Method | Path                           | Description                           |
| ----------------------- | ------ | ------------------------------ | ------------------------------------- |
| `channel.list`          | GET    | `/channels`                    | List the channels the user can access |
| `channel.create`        | POST   | `/channels`                    | Create a channel                      |
| `channel.get`           | GET    | `/channels/:channelId`         | Get a channel                         |
| `channel.update`        | PUT    | `/channels/:channelId`         | Rename a channel                      |
| `channel.delete`        | DELETE | `/channels/:channelId`         | Delete a channel                      |
| `channel.member.list`   | GET    | `/channels/:channelId/members` | List a channel's members              |
| `channel.member.update` | PUT    | `/channels/:channelId/members` | Set who can access a channel          |
| `channel.leave`         | POST   | `/channels/:channelId/leave`   | Leave a channel                       |

### Unread & mentions

| Procedure                 | Method | Path                                     | Description                                  |
| ------------------------- | ------ | ---------------------------------------- | -------------------------------------------- |
| `channel.unread.list`     | GET    | `/workspaces/:workspaceId/unread`        | Unread messages and mentions per channel     |
| `channel.unread.markRead` | POST   | `/channels/:channelId/read`              | Move the read position to a message          |
| `channel.audience`        | GET    | `/channels/:channelId/audience`          | List everyone who can read a channel         |
| `mention.list`            | GET    | `/workspaces/:workspaceId/mentions`      | List messages that mention the user          |
| `mention.markRead`        | POST   | `/workspaces/:workspaceId/mentions/read` | Mark one, a thread's or all mentions as read |

### Messages, threads & reactions

| Procedure                 | Method | Path                              | Description                        |
| ------------------------- | ------ | --------------------------------- | ---------------------------------- |
| `message.create`          | POST   | `/messages`                       | Create a message or thread reply   |
| `message.list`            | GET    | `/messages`                       | Cursor-paginated channel messages  |
| `message.update`          | PUT    | `/messages/:messageId`            | Edit an authored message           |
| `message.delete`          | DELETE | `/messages/:messageId`            | Soft-delete an authored message    |
| `message.restore`         | POST   | `/messages/:messageId/restore`    | Restore a soft-deleted message     |
| `message.thread.list`     | GET    | `/messages/:messageId/thread`     | List a thread's parent and replies |
| `message.reaction.toggle` | POST   | `/messages/:messageId/reactions`  | Toggle an emoji reaction           |
| `message.pin.list`        | GET    | `/channels/:channelId/pins`       | List a channel's pinned messages   |
| `message.pin.set`         | PUT    | `/messages/:messageId/pin`        | Pin or unpin a message             |
| `message.search`          | GET    | `/workspaces/:workspaceId/search` | Search messages the user can read  |

### Attachments

| Procedure                 | Method | Path                         | Description                              |
| ------------------------- | ------ | ---------------------------- | ---------------------------------------- |
| `attachment.deleteUpload` | DELETE | `/attachments/:attachmentId` | Delete your own upload before it is sent |

### Realtime

| Procedure        | Method | Path              | Description                 |
| ---------------- | ------ | ----------------- | --------------------------- |
| `realtime.token` | POST   | `/realtime/token` | Create a token for one room |

### AI

| Procedure                     | Method | Path                   | Description                         |
| ----------------------------- | ------ | ---------------------- | ----------------------------------- |
| `ai.thread.summary.generate`  | GET    | `/ai/thread/summary`   | Stream a summary of a thread        |
| `ai.channel.catchUp.generate` | GET    | `/ai/channel/catch-up` | Stream a summary of missed messages |
| `ai.compose.generate`         | POST   | `/ai/compose/generate` | Stream a rewritten message draft    |

---

## Data model

The schema lives in `prisma/schema.prisma`. Users and workspaces are ordinary tables, so every channel, message and reaction has a real foreign key to them.

- **User, Session, Account, Verification** — managed by Better Auth. `isAnonymous` marks demo guests.
- **Organization, Member, Invitation** — workspaces, roles and pending invitations. The organization ID is the workspace ID.
- **Channel, ChannelMember** — channels belong to a workspace and are unique by name within it. Channel access is tied to the workspace membership, so leaving a workspace also removes channel access.
- **Message** — Tiptap JSON content, with `editedAt` and a soft-delete `deletedAt`. `threadId` points a reply at its parent, `pinnedAt` marks a pinned message, and `searchWords` holds its words for the full-text index.
- **Attachment** — an uploaded image, its owner and the message it was sent with.
- **MessageReaction** — one row per user, message and emoji.
- **ChannelRead** — how far each user has read in a channel.
- **MessageMention** — one row per person named in a message, and when they read it.
- **WorkspaceActivity** — recent joins and departures.

---

## Security

Security is enforced in depth rather than at a single gateway.

- **Bot detection at the edge** — `proxy.ts` runs Arcjet bot detection on every non-static route, allowlisting search engines, monitors, previews, and trusted webhooks. UploadThing callbacks are explicitly excluded.
- **Authenticated routes** — `proxy.ts` redirects visitors without a session cookie. That is only a shortcut: layouts and every procedure validate the session itself.
- **Workspace scoping** — the workspace middleware checks membership and role in the database on every request.
- **One channel access rule** — every channel, message, thread, reaction and AI procedure goes through `server/services/channel-access.ts`.
- **Tiered rate limiting** — Arcjet sliding-window rules are applied per operation class: reads (180/min), writes (50/min), heavy writes (8/min), and AI generation (6/min).
- **Demo limits** — five demo starts per 10 minutes and ten AI requests per hour for each IP address, five uploads per guest, and a cap on active guests.
- **Authenticated realtime** — sockets need a signed, single-room token, and only the app server can publish. Typing is the one thing a client can send. See [Realtime model](#realtime-model).
- **Upload ownership** — every upload is recorded with its owner. Only the owner can attach it, once, or delete it.
- **Input validation** — every procedure validates input with Zod schemas in `schemas/`.
- **Safe deletion** — soft deletes are redacted before leaving the server, so deleted content is never recoverable by other members.

### Known limits

- The app sends no email, so addresses are not verified and there is no self-service password reset. Invitations are links you share yourself.
- Realtime delivery is best effort. If the Worker is down, changes are still saved and appear on the next load or reconnect.

---

## Engineering highlights

- **Type-safe API end to end** — oRPC procedures are inferred on the client, so requests, responses, and errors share a single source of truth without hand-written types or code generation.
- **One client for server and browser** — the same router client powers SSR prefetching (`server/orpc.ts`) and browser queries (`lib/orpc.ts`), rendered through TanStack Query.
- **Custom serialization** — a query client using oRPC's `StandardRPCJsonSerializer` correctly transports `BigInt`, `Map`, `Set`, and other values that JSON would otherwise lose.
- **Streaming AI over RPC** — AI responses are returned as oRPC event iterators and streamed to the UI as they are generated, rather than waiting for a full completion.
- **Edge realtime** — presence and message events are handled by a single Cloudflare Durable Object per room with connection hibernation, avoiding polling and server fan-out.
- **Explicit deletion semantics** — soft delete plus redaction gives users an undo without ever exposing deleted content.
- **Quality tooling** — conventional commits enforced by commitlint, pre-commit lint/format via Husky and lint-staged, and Knip for dead-code and unused-dependency detection.

---

## Deployment

Teamora deploys as two pieces:

1. **Next.js application** — build with `pnpm build` and deploy to any Node-compatible host (for example Vercel). Provide all server and client environment variables from the [Environment variables](#environment-variables) section.
2. **Realtime Worker** — set its secret with `pnpm exec wrangler secret put REALTIME_SECRET` (the same value as the app), deploy it with `pnpm wrangler:deploy`, then set `NEXT_PUBLIC_PARTYKIT_HOST` in the Next.js app to the deployed Worker host.

Run `npx prisma migrate deploy` against the production database before starting the application.
