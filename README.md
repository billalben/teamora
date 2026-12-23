# Teamora

Realtime team chat with channels, threads and search. When you come back to a busy channel, AI tells you what you missed and links every point to the original messages.

**[Try the live demo](https://teamora.billalbenz.com)**: one click, no account. You get your own private workspace with sample conversations.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="public/screenshots/workspace-dark.webp" />
  <img src="public/screenshots/workspace-light.webp" alt="A Teamora channel with a thread open beside it" />
</picture>

## Features

- **Channels and threads.** Channels are private to their members and workspace admins. Every message and reply has a link.
- **Live updates.** Messages, reactions, presence and typing appear as they happen. Your own changes show immediately and roll back if they fail.
- **Unread and mentions.** Channels show how much is new, a line marks where you left off, and reading clears it in every tab. Mentions collect in an inbox.
- **Search and `⌘K`.** Finds messages and replies by the start of any word, ignoring case and accents. The same menu jumps to channels and people and runs common actions.
- **AI you can check.** Catch up on a channel, summarize a thread, or improve a draft. Catch-up points link to their sources, and drafts change only if you accept.
- **A careful composer.** Formatting, code blocks and pasted images. Drafts are kept for each conversation, and a message that fails to send waits for a retry.
- **Pins, reactions, and delete with undo.**
- **Workspaces.** Owner, admin and member roles, with invitation links that only the invited email address can accept.

It works by keyboard and on small screens, in light and dark.

## Architecture

```mermaid
flowchart LR
  Browser["Browser<br/>React, TanStack Query"]

  subgraph App["Next.js app"]
    Proxy["proxy.ts<br/>bot detection"]
    RPC["oRPC procedures<br/>session, role, rate limit"]
    Access["Services<br/>channel access, publishing"]
  end

  subgraph Worker["Cloudflare Worker"]
    Room["Durable Object<br/>one per room"]
  end

  DB[("PostgreSQL")]
  AI["OpenRouter"]
  Files["UploadThing"]

  Browser -->|"typed RPC"| Proxy --> RPC --> Access
  Access -->|"Prisma"| DB
  Access -->|"publish, after saving"| Room
  Room -->|"events over WebSocket"| Browser
  RPC -->|"streamed answers"| AI
  Browser -->|"images"| Files
```

A change follows the same path every time:

1. The browser updates its cache, then calls a procedure.
2. The procedure checks the session, the workspace role, the rate limit and access to the channel.
3. It saves the change, then publishes an event to the room.
4. Everyone else in the room applies the event. The tab that made the change is skipped, because it already has it.

## Design decisions

**The browser listens, and only the server publishes.** The Worker has no database, so it can't know who may read a channel. The app checks access and signs a token for one user and one room, valid for 60 seconds. If clients could send events, anyone in a room could forge a message. Typing is the one exception: the room takes the name from the token and stores nothing.

**Losing access takes effect immediately.** Checking access only when a socket opens would let a removed member keep listening. Removing someone, changing a role or deleting a channel closes the connections it affects. Every connection is also renewed after 15 minutes, which repeats the check.

**One function decides who can read a channel.** Messages, threads, search, mentions, pins and AI all use `server/services/channel-access.ts`. Search narrows to the channels you can open _before_ it looks at messages, so a private channel can't leak through a result or a count.

**Search uses Postgres, not a separate service.** Each message stores its normalized words in a column with a full-text index. There is nothing to keep in sync, and permissions are part of the same query. The trade-off is ranking: results are newest first, with no typo tolerance.

**AI output is untrusted.** The model cites messages by number, and the app builds the links from its own IDs. Summaries load no images, so text planted in a message can't use one to send data elsewhere.

**Every demo visitor gets their own workspace.** A shared demo account would let visitors read and vandalize each other's messages. Each visitor becomes a temporary guest with a private copy, which expires after 24 hours. The same content fills the local database with `pnpm db:seed`.

**Deleting is reversible, but not readable.** A deleted message stays in the database so that its author can restore it. Everyone else receives a placeholder: the content is removed on the server, not hidden in the browser.

### Known limits

- The app sends no email. Addresses are not verified, there is no password reset, and you share invitation links yourself.
- Realtime delivery is best effort. If the Worker is down, changes are still saved and appear on the next load or reconnect.
- AI answers depend on the model. With the default free one they can be slow, and they can contain mistakes.

## Tech stack

| Layer    | Technologies                                                    |
| -------- | --------------------------------------------------------------- |
| App      | Next.js 16 (App Router), React 19, TypeScript                   |
| API      | oRPC, Zod, TanStack Query                                       |
| Data     | PostgreSQL, Prisma 7                                            |
| Auth     | Better Auth, with its organization plugin for workspaces        |
| Realtime | Cloudflare Workers and Durable Objects, `partyserver`           |
| AI       | Vercel AI SDK, OpenRouter                                       |
| UI       | Tailwind CSS 4, shadcn/ui on Base UI, Tiptap                    |
| Services | Arcjet for bot detection and rate limits, UploadThing for files |
| Quality  | Vitest, ESLint, Prettier, Knip, commitlint                      |

## Getting started

You need:

- **Node.js** 22.12 or newer, or 24
- **pnpm**
- **Docker**, for the local database
- Free accounts with [Arcjet](https://arcjet.com), [UploadThing](https://uploadthing.com) and [OpenRouter](https://openrouter.ai)

**1. Install and configure.**

```bash
pnpm install
cp .env.example .env.local
```

Fill in the empty values in `.env.local`. The two secrets are random strings that you generate with `openssl rand -base64 32`.

**2. Start the database.**

```bash
pnpm db:up
pnpm exec prisma migrate dev
```

**3. Start the app and the realtime Worker**, in two terminals.

```bash
pnpm dev
```

```bash
pnpm wrangler:dev
```

Open [http://localhost:3000](http://localhost:3000) and choose **Try the demo**. For a permanent local account with the same content, run `pnpm db:seed`. The sign-in details are in [`prisma/seed.ts`](prisma/seed.ts).

### Environment variables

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

`lib/env.ts` validates these at startup, so a missing value stops the app with a clear error.

### Scripts

| Command                        | Description                                          |
| ------------------------------ | ---------------------------------------------------- |
| `pnpm dev`                     | Start the app                                        |
| `pnpm wrangler:dev`            | Start the realtime Worker                            |
| `pnpm build` / `pnpm start`    | Build and run for production                         |
| `pnpm test`                    | Run the tests (needs `pnpm db:up`)                   |
| `pnpm typecheck` / `pnpm lint` | Check types and code style                           |
| `pnpm knip`                    | Find unused code and dependencies                    |
| `pnpm format`                  | Format every file                                    |
| `pnpm db:up` / `pnpm db:down`  | Start or stop the local database                     |
| `pnpm db:seed`                 | Create a local account with the sample workspace     |
| `pnpm wrangler:types`          | Regenerate Worker types after a configuration change |
| `pnpm wrangler:deploy`         | Deploy the Worker                                    |
| `pnpm wrangler:tail`           | Stream logs from the deployed Worker                 |

### Tests

- `unit`: cache updates, search words, drafts and other pure logic.
- `server`: real procedures and sessions against a separate `teamora_test` database, which is created automatically. Most of these cover who can see or change what.
- `realtime`: the real Worker, started locally.

Run one group with `pnpm test --project server`.

## Project structure

```
app/          Routes, layouts and API handlers only
features/     UI and client logic, one folder per feature
server/       oRPC router, middlewares, services and the demo content
schemas/      Zod schemas shared by the app, the browser and the Worker
realtime/     Cloudflare Worker
components/   shadcn/ui and shared components
lib/          Query cache, rich text and other helpers
prisma/       Schema, migrations and seed
tests/        Unit, server and realtime tests
```

[`AGENTS.md`](AGENTS.md) describes the conventions in more detail, for people and for coding agents.

## Reference

<details>
<summary><strong>API procedures</strong></summary>

The router is in `server/router/` and is served from `/rpc`. The browser gets its types directly from it, so there is no generated client.

#### Demo

| Procedure    | Method | Path    | Description                                |
| ------------ | ------ | ------- | ------------------------------------------ |
| `demo.start` | POST   | `/demo` | Sign in as a guest with a sample workspace |

#### Workspace & members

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

#### Channels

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

#### Unread & mentions

| Procedure                 | Method | Path                                     | Description                                  |
| ------------------------- | ------ | ---------------------------------------- | -------------------------------------------- |
| `channel.unread.list`     | GET    | `/workspaces/:workspaceId/unread`        | Unread messages and mentions per channel     |
| `channel.unread.markRead` | POST   | `/channels/:channelId/read`              | Move the read position to a message          |
| `channel.audience`        | GET    | `/channels/:channelId/audience`          | List everyone who can read a channel         |
| `mention.list`            | GET    | `/workspaces/:workspaceId/mentions`      | List messages that mention the user          |
| `mention.markRead`        | POST   | `/workspaces/:workspaceId/mentions/read` | Mark one, a thread's or all mentions as read |

#### Messages, threads & reactions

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

#### Attachments

| Procedure                 | Method | Path                         | Description                              |
| ------------------------- | ------ | ---------------------------- | ---------------------------------------- |
| `attachment.deleteUpload` | DELETE | `/attachments/:attachmentId` | Delete your own upload before it is sent |

#### Realtime

| Procedure        | Method | Path              | Description                 |
| ---------------- | ------ | ----------------- | --------------------------- |
| `realtime.token` | POST   | `/realtime/token` | Create a token for one room |

#### AI

| Procedure                     | Method | Path                   | Description                         |
| ----------------------------- | ------ | ---------------------- | ----------------------------------- |
| `ai.thread.summary.generate`  | GET    | `/ai/thread/summary`   | Stream a summary of a thread        |
| `ai.channel.catchUp.generate` | GET    | `/ai/channel/catch-up` | Stream a summary of missed messages |
| `ai.compose.generate`         | POST   | `/ai/compose/generate` | Stream a rewritten message draft    |

</details>

<details>
<summary><strong>Data model</strong></summary>

- **User, Session, Account, Verification** — managed by Better Auth. `isAnonymous` marks demo guests.
- **Organization, Member, Invitation** — workspaces, roles and pending invitations. The organization ID is the workspace ID.
- **Channel, ChannelMember** — channels belong to a workspace and are unique by name within it. Channel access is tied to the workspace membership, so leaving a workspace also removes channel access.
- **Message** — Tiptap JSON content, with `editedAt` and a soft-delete `deletedAt`. `threadId` points a reply at its parent, `pinnedAt` marks a pinned message, and `searchWords` holds its words for the full-text index.
- **Attachment** — an uploaded image, its owner and the message it was sent with.
- **MessageReaction** — one row per user, message and emoji.
- **ChannelRead** — how far each user has read in a channel.
- **MessageMention** — one row per person named in a message, and when they read it.
- **WorkspaceActivity** — recent joins and departures.

</details>

<details>
<summary><strong>Security measures</strong></summary>

- **Bot detection at the edge** — `proxy.ts` runs Arcjet bot detection on every non-static route, allowlisting search engines, monitors, previews, and trusted webhooks. UploadThing callbacks are explicitly excluded.
- **Authenticated routes** — `proxy.ts` redirects visitors without a session cookie. That is only a shortcut: layouts and every procedure validate the session itself.
- **Workspace scoping** — the workspace middleware checks membership and role in the database on every request.
- **One channel access rule** — every channel, message, thread, reaction and AI procedure goes through `server/services/channel-access.ts`.
- **Tiered rate limiting** — Arcjet sliding-window rules are applied per operation class: reads (180/min), writes (50/min), heavy writes (8/min), and AI generation (6/min).
- **Demo limits** — five demo starts per 10 minutes and ten AI requests per hour for each IP address, five uploads per guest, and a cap on active guests.
- **Authenticated realtime** — sockets need a signed, single-room token, and only the app server can publish. Typing is the one thing a client can send.
- **Upload ownership** — every upload is recorded with its owner. Only the owner can attach it, once, or delete it.
- **Input validation** — every procedure validates input with Zod schemas in `schemas/`.
- **Safe deletion** — soft deletes are redacted before leaving the server, so deleted content is never recoverable by other members.

</details>

## Deployment

The app and the Worker deploy separately.

1. **Database.** Run `pnpm exec prisma migrate deploy` with `DATABASE_URL` set to the production database.
2. **Worker.** Set its secret with `pnpm exec wrangler secret put REALTIME_SECRET`, then run `pnpm wrangler:deploy`.
3. **App.** Deploy to any Node.js host, such as Vercel, with all the [environment variables](#environment-variables). `REALTIME_SECRET` must match the Worker, `BETTER_AUTH_URL` is the public address of the app, and `NEXT_PUBLIC_PARTYKIT_HOST` is the address of the Worker. Set them before building.
