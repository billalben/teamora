import { vi } from "vitest";
import { session } from "./session";

// Procedures run outside a Next.js request, so requests are faked here.
vi.mock("next/headers", () => ({
  headers: async () => session.headers,
  cookies: async () => ({
    get: () => undefined,
    set: (name: string, value: string) => session.cookies.set(name, value),
  }),
}));

vi.mock("next/server", async (importOriginal) => ({ ...(await importOriginal<object>()), after: vi.fn() }));

// Arcjet and UploadThing are external services.
vi.mock("@/server/middlewares/security", async () => {
  const { base } = await import("@/server/middlewares/base");
  const allow = base.middleware(({ next }) => next());

  return {
    standardSecurityMiddleware: allow,
    readSecurityMiddleware: allow,
    writeSecurityMiddleware: allow,
    heavyWriteSecurityMiddleware: allow,
    aiSecurityMiddleware: allow,
    demoSecurityMiddleware: allow,
    guestAiSecurityMiddleware: allow,
  };
});

vi.mock("@/server/uploadthing", () => ({ utapi: { deleteFiles: vi.fn(async () => ({ success: true })) } }));

vi.mock("@/server/services/realtime", async (importOriginal) => {
  const { channelRoom, workspaceRoom } = await import("@/lib/realtime/rooms");
  const notifyRoom = vi.fn<(room: string, command: object) => Promise<void>>(async () => undefined);

  return {
    ...(await importOriginal<object>()),
    notifyRoom,
    disconnectFromChannels: vi.fn(async (channels: { id: string }[], disconnect: unknown) => {
      await Promise.all(channels.map(({ id }) => notifyRoom(channelRoom(id), { disconnect })));
    }),
    notifyUnreadChanged: vi.fn(async (workspaceId: string, recipients: string[]) => {
      if (recipients.length > 0) {
        await notifyRoom(workspaceRoom(workspaceId), { event: { type: "unread:changed" }, recipients });
      }
    }),
  };
});
