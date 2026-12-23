import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, expect, it } from "vitest";
import { unstable_startWorker } from "wrangler";
import { channelRoom, workspaceRoom } from "@/lib/realtime/rooms";
import { createRoomToken } from "@/lib/realtime/token";
import { ACCESS_REVOKED_CODE, type RoomCommand } from "@/schemas/realtime";

const SECRET = "worker-test-secret-of-32-characters";

let worker: Awaited<ReturnType<typeof unstable_startWorker>>;
let origin: string;
let room: string;

beforeAll(async () => {
  worker = await unstable_startWorker({
    config: "wrangler.jsonc",
    bindings: { REALTIME_SECRET: { type: "secret_text", value: SECRET } },
    dev: { server: { port: 0 }, inspector: false, persist: false, watch: false, logLevel: "error" },
  });
  origin = (await worker.url).origin;
});

afterAll(() => worker.dispose());

beforeEach(() => {
  room = channelRoom(randomUUID());
});

type Listener = { events: { type: string }[]; closed: Promise<number>; socket: WebSocket };

/** Opens a socket, or returns null when the Worker refuses it. */
function connect(token: string | null, { target = room, clientId = "tab" } = {}): Promise<Listener | null> {
  const query = new URLSearchParams({ clientId, ...(token === null ? {} : { token }) });
  const socket = new WebSocket(`${origin.replace("http", "ws")}/parties/chat/${target}?${query}`);
  const events: Listener["events"] = [];
  const closed = new Promise<number>((resolve) => socket.addEventListener("close", ({ code }) => resolve(code)));

  socket.addEventListener("message", ({ data }) => events.push(JSON.parse(data)));

  return new Promise((resolve) => {
    socket.addEventListener("open", () => resolve({ events, closed, socket }));
    socket.addEventListener("error", () => resolve(null));
  });
}

async function join(userId: string, options?: Parameters<typeof connect>[1]) {
  const token = await createRoomToken(SECRET, { room: options?.target ?? room, userId });
  const listener = await connect(token, options);

  if (!listener) throw new Error(`${userId} was refused`);

  return listener;
}

const command = (body: Partial<RoomCommand>, { secret = SECRET, target = room } = {}) =>
  fetch(`${origin}/parties/chat/${target}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${secret}` },
    body: JSON.stringify({ issuedAt: Date.now(), ...body }),
  });

const updated: RoomCommand["event"] = { type: "workspace:updated" };

it("refuses connections without a valid token for the room", async () => {
  const otherRoom = await createRoomToken(SECRET, { room: channelRoom("other"), userId: "mia" });
  const expired = await createRoomToken(SECRET, { room, userId: "mia" }, Date.now() - 3_600_000);
  const forged = await createRoomToken("another-secret", { room, userId: "mia" });

  for (const token of [null, "", "nonsense", otherRoom, expired, forged]) {
    expect(await connect(token)).toBeNull();
  }
});

it("accepts commands only from the app server", async () => {
  expect((await command({ event: updated }, { secret: "wrong" })).status).toBe(401);
  expect((await fetch(`${origin}/parties/chat/${room}`)).status).toBe(401);
  expect((await command({ event: { type: "made-up" } as never })).status).toBe(400);
  expect((await command({ event: updated })).status).toBe(204);
});

it("sends events to everyone but the tab that caused them", async () => {
  const sender = await join("mia", { clientId: "sender" });
  const other = await join("mia", { clientId: "other-tab" });

  await command({ event: updated, excludeClientId: "sender" });

  await expect.poll(() => other.events).toEqual([updated]);
  expect(sender.events).toEqual([]);
});

it("sends events with recipients only to those people", async () => {
  const mia = await join("mia");
  const ben = await join("ben");

  await command({ event: { type: "unread:changed" }, recipients: ["mia"] });
  await command({ event: updated });

  await expect.poll(() => ben.events).toEqual([updated]);
  await expect.poll(() => mia.events).toEqual([{ type: "unread:changed" }, updated]);
});

const typing = (threadId: string | null = null) => JSON.stringify({ type: "typing", threadId });

it("tells others who is typing, by their token", async () => {
  const mia = await join("mia");
  const otherTab = await join("mia", { clientId: "other-tab" });
  const ben = await join("ben");

  mia.socket.send(JSON.stringify({ type: "typing", threadId: "thread", userId: "ben" }));
  // Too soon after the first.
  mia.socket.send(typing());

  await expect
    .poll(() => ben.events)
    .toEqual([{ type: "typing:started", payload: { userId: "mia", threadId: "thread" } }]);
  await command({ event: updated });
  await expect.poll(() => ben.events).toHaveLength(2);
  expect(mia.events).toEqual([updated]);
  expect(otherTab.events).toEqual([updated]);
});

it("ignores anything else a client sends", async () => {
  const attacker = await join("zoe");
  const victim = await join("mia");

  for (const message of [JSON.stringify({ type: "workspace:deleted" }), "nonsense", typing("x".repeat(500))]) {
    attacker.socket.send(message);
  }
  await command({ event: updated });

  await expect.poll(() => victim.events).toEqual([updated]);
});

it("disconnects people who lose access, and refuses the tokens they still hold", async () => {
  const removed = await join("mia");
  const remaining = await join("ben");
  const heldToken = await createRoomToken(SECRET, { room, userId: "mia" });

  await command({ disconnect: ["mia"] });
  await command({ event: updated });

  await expect.poll(() => remaining.events).toEqual([updated]);
  expect(removed.events).toEqual([]);
  expect(await removed.closed).toBe(ACCESS_REVOKED_CODE);

  expect(await connect(heldToken)).toBeNull();

  // Being added back issues a newer token.
  await new Promise((resolve) => setTimeout(resolve, 5));
  await join("mia");
  expect(remaining.socket.readyState).toBe(WebSocket.OPEN);
});

it("doesn't pass on typing in a workspace room", async () => {
  const target = workspaceRoom(randomUUID());
  const mia = await join("mia", { target });
  const ben = await join("ben", { target });

  mia.socket.send(typing());
  await new Promise((resolve) => setTimeout(resolve, 200));

  expect(ben.events.map(({ type }) => type)).not.toContain("typing:started");
});

it("tracks who is online in a workspace", async () => {
  const target = workspaceRoom(randomUUID());
  const mia = await join("mia", { target });
  const ben = await join("ben", { target });
  const online = () =>
    (mia.events.at(-1) as { payload?: { userIds: string[] } } | undefined)?.payload?.userIds.toSorted();

  await expect.poll(online).toEqual(["ben", "mia"]);
  ben.socket.close();
  await expect.poll(online).toEqual(["mia"]);
});
