import { vi } from "vitest";
import { session } from "./session";

// Procedures run outside a Next.js request, so requests are faked here.
vi.mock("next/headers", () => ({
  headers: async () => session.headers,
  cookies: async () => ({ get: () => undefined, set: () => undefined }),
}));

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
  };
});

vi.mock("@/server/uploadthing", () => ({ utapi: { deleteFiles: vi.fn(async () => ({ success: true })) } }));

vi.mock("@/server/services/realtime", async (importOriginal) => {
  const { channelRoom } = await import("@/lib/realtime/rooms");
  const notifyRoom = vi.fn(async () => undefined);

  return {
    ...(await importOriginal<object>()),
    notifyRoom,
    disconnectFromChannels: vi.fn(async (channels: { id: string }[], disconnect: unknown) => {
      await Promise.all(channels.map(({ id }) => notifyRoom(...([channelRoom(id), { disconnect }] as unknown as []))));
    }),
  };
});
