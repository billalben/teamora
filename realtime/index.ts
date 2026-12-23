import { type Connection, type ConnectionContext, routePartykitRequest, Server } from "partyserver";
import { isWorkspaceRoom } from "@/lib/realtime/rooms";
import { TOKEN_LIFETIME_MS, verifyRoomToken } from "@/lib/realtime/token";
import {
  ACCESS_REVOKED_CODE,
  REAUTHENTICATE_CODE,
  type RealtimeEvent,
  type RoomCommand,
  roomCommandSchema,
  typingMessageSchema,
} from "@/schemas/realtime";

/**
 * Access is only checked when a socket opens, so none stays open longer than
 * this. It bounds the effect of a missed disconnect or a signed-out session.
 */
const MAX_CONNECTION_AGE_MS = 15 * 60 * 1000;

/** Typing is repeated while someone types. Anything faster is dropped. */
const MIN_TYPING_INTERVAL_MS = 1_000;
const MAX_CLIENT_MESSAGE_LENGTH = 200;

// Set by the Worker from a verified token, replacing anything the client sent.
const USER_ID_HEADER = "x-room-user-id";
const ISSUED_AT_HEADER = "x-room-token-issued-at";

const REVOCATIONS_KEY = "revocations";

type ConnectionState = { userId: string; clientId: string | null; connectedAt: number; lastTypingAt?: number };
type Revocations = Record<string, number>;

/**
 * One room per workspace and per channel. The app server decides who may join
 * and what is broadcast; a client can only listen, and say that its user is typing.
 */
export class Chat extends Server<Env> {
  static options = {
    hibernate: true,
  };

  /** Refuses people who lost access after their token was issued. */
  async fetch(request: Request) {
    const userId = request.headers.get(USER_ID_HEADER);

    if (userId) {
      const revokedAt = (await this.getRevocations())[userId] ?? 0;

      if (Number(request.headers.get(ISSUED_AT_HEADER)) <= revokedAt) {
        return new Response("Access revoked", { status: 403 });
      }
    }

    return super.fetch(request);
  }

  async onConnect(connection: Connection<ConnectionState>, { request }: ConnectionContext) {
    connection.setState({
      userId: request.headers.get(USER_ID_HEADER)!,
      clientId: new URL(request.url).searchParams.get("clientId"),
      connectedAt: Date.now(),
    });

    if ((await this.ctx.storage.getAlarm()) === null) {
      await this.ctx.storage.setAlarm(Date.now() + MAX_CONNECTION_AGE_MS);
    }

    this.broadcastPresence();
  }

  /** Tells others in the channel that someone is typing. Who it is comes from their token. */
  onMessage(connection: Connection<ConnectionState>, data: string | ArrayBuffer | ArrayBufferView) {
    const { state } = connection;
    const now = Date.now();

    if (!state || isWorkspaceRoom(this.name)) return;
    if (typeof data !== "string" || data.length > MAX_CLIENT_MESSAGE_LENGTH) return;
    if (now - (state.lastTypingAt ?? 0) < MIN_TYPING_INTERVAL_MS) return;

    const message = typingMessageSchema.safeParse(parseJson(data));
    if (!message.success) return;

    connection.setState({ ...state, lastTypingAt: now });
    this.send(
      { type: "typing:started", payload: { userId: state.userId, threadId: message.data.threadId } },
      { excludeUserId: state.userId }
    );
  }

  onClose() {
    this.broadcastPresence();
  }

  onError() {
    this.broadcastPresence();
  }

  /** Commands from the app server. The Worker has already authenticated them. */
  async onRequest(request: Request) {
    const command = roomCommandSchema.safeParse(await request.json().catch(() => null));

    if (request.method !== "POST" || !command.success) {
      return new Response("Invalid command", { status: 400 });
    }

    const { event, excludeClientId, recipients, disconnect, issuedAt } = command.data;

    // Before disconnecting, so people learn why they are being disconnected.
    if (event) this.send(event, { excludeClientId, recipients });
    if (disconnect) await this.disconnect(disconnect, issuedAt);

    return new Response(null, { status: 204 });
  }

  async onAlarm() {
    const now = Date.now();
    let oldest: number | null = null;

    for (const connection of this.getConnections<ConnectionState>()) {
      const connectedAt = connection.state?.connectedAt ?? 0;

      if (now - connectedAt >= MAX_CONNECTION_AGE_MS) {
        connection.close(REAUTHENTICATE_CODE, "Reauthenticate");
      } else {
        oldest = Math.min(oldest ?? connectedAt, connectedAt);
      }
    }

    if (oldest !== null) await this.ctx.storage.setAlarm(oldest + MAX_CONNECTION_AGE_MS);
  }

  private send(
    event: RealtimeEvent,
    {
      excludeClientId,
      excludeUserId,
      recipients,
    }: Pick<RoomCommand, "excludeClientId" | "recipients"> & { excludeUserId?: string } = {}
  ) {
    const message = JSON.stringify(event);

    for (const connection of this.getConnections<ConnectionState>()) {
      // A closing connection stays listed until the client confirms, and sending to it throws.
      if (connection.readyState !== WebSocket.OPEN) continue;
      if (excludeClientId && connection.state?.clientId === excludeClientId) continue;
      if (excludeUserId && connection.state?.userId === excludeUserId) continue;
      if (recipients && !recipients.includes(connection.state?.userId ?? "")) continue;

      connection.send(message);
    }
  }

  private async disconnect(target: NonNullable<RoomCommand["disconnect"]>, issuedAt: number) {
    const connections = [...this.getConnections<ConnectionState>()];
    const userIds = target === "everyone" ? connections.flatMap(({ state }) => (state ? [state.userId] : [])) : target;

    // Recorded first, so nobody slips back in with a token they already hold.
    // Older entries only match tokens that have expired by now.
    const recent = Object.entries(await this.getRevocations()).filter(([, at]) => issuedAt - at < TOKEN_LIFETIME_MS);
    const added = userIds.map((userId) => [userId, issuedAt] as const);
    await this.ctx.storage.put(REVOCATIONS_KEY, Object.fromEntries([...recent, ...added]) satisfies Revocations);

    for (const connection of connections) {
      if (connection.state && userIds.includes(connection.state.userId)) {
        connection.close(ACCESS_REVOKED_CODE, "Access revoked");
      }
    }
  }

  private async getRevocations() {
    return (await this.ctx.storage.get<Revocations>(REVOCATIONS_KEY)) ?? {};
  }

  private broadcastPresence() {
    if (!isWorkspaceRoom(this.name)) return;

    const userIds = new Set<string>();

    for (const { state, readyState } of this.getConnections<ConnectionState>()) {
      if (state && readyState === WebSocket.OPEN) userIds.add(state.userId);
    }

    this.send({ type: "presence:updated", payload: { userIds: [...userIds] } });
  }
}

function parseJson(data: string): unknown {
  try {
    return JSON.parse(data);
  } catch {
    return null;
  }
}

async function sha256(value: string) {
  return new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value)));
}

/** Compares hashes in full, so timing says nothing about the secret. */
async function isAppServer(request: Request, secret: string) {
  const actual = await sha256(request.headers.get("Authorization") ?? "");
  const expected = await sha256(`Bearer ${secret}`);

  return actual.reduce((difference, byte, index) => difference | (byte ^ expected[index]), 0) === 0;
}

export default {
  async fetch(request, env) {
    const response = await routePartykitRequest(request, env, {
      onBeforeConnect: async (upgrade, { name }) => {
        const token = new URL(request.url).searchParams.get("token") ?? "";

        const claims = await verifyRoomToken(env.REALTIME_SECRET, token, name);

        if (!claims) return new Response("Unauthorized", { status: 401 });

        const headers = new Headers(upgrade.headers);
        headers.set(USER_ID_HEADER, claims.userId);
        headers.set(ISSUED_AT_HEADER, String(claims.issuedAt));

        return new Request(upgrade, { headers });
      },
      onBeforeRequest: async () => {
        if (!(await isAppServer(request, env.REALTIME_SECRET))) {
          return new Response("Unauthorized", { status: 401 });
        }
      },
    });

    return response ?? new Response("Not Found", { status: 404 });
  },
} satisfies ExportedHandler<Env>;
