import { z } from "zod";
import { messageSchema, reactionSchema } from "./message";

const messagePayload = z.object({ message: messageSchema });
const userPayload = z.object({ userId: z.string() });
const channelPayload = z.object({ channelId: z.string() });

/**
 * The only thing a client can send, in a channel room. The room adds who it is
 * from, and nothing is stored.
 */
export const typingMessageSchema = z.object({ type: z.literal("typing"), threadId: z.string().max(64).nullable() });

export type TypingMessage = z.infer<typeof typingMessageSchema>;

/** Everything a client can receive. All but typing comes from the app server. */
export const realtimeEventSchema = z.discriminatedUnion("type", [
  // Channel room. Threads share it: a reply is a message with `threadId` set.
  z.object({ type: z.literal("message:created"), payload: messagePayload }),
  z.object({ type: z.literal("message:updated"), payload: messagePayload }),
  z.object({
    type: z.literal("reaction:updated"),
    payload: z.object({
      messageId: z.string(),
      threadId: z.string().nullable(),
      reactions: z.array(reactionSchema),
    }),
  }),
  z.object({
    type: z.literal("typing:started"),
    payload: z.object({ userId: z.string(), threadId: z.string().nullable() }),
  }),

  // Workspace room. These only say what changed: clients refetch, so everyone
  // sees what the server allows them to see.
  z.object({ type: z.literal("presence:updated"), payload: z.object({ userIds: z.array(z.string()) }) }),
  z.object({ type: z.literal("members:changed"), payload: userPayload }),
  z.object({ type: z.literal("member:removed"), payload: userPayload }),
  z.object({ type: z.literal("workspace:updated") }),
  z.object({ type: z.literal("workspace:deleted") }),
  z.object({ type: z.literal("channels:changed"), payload: channelPayload }),

  // Also in the workspace room, but only sent to the people concerned.
  z.object({
    type: z.literal("message:posted"),
    payload: z.object({ channelId: z.string(), authorId: z.string(), createdAt: z.coerce.date() }),
  }),
  z.object({ type: z.literal("unread:changed") }),
]);

export type RealtimeEvent = z.infer<typeof realtimeEventSchema>;

/** What the app server asks a room to do. */
export const roomCommandSchema = z.object({
  event: realtimeEventSchema.optional(),
  /** The tab that caused the event, which has already applied it. */
  excludeClientId: z.string().optional(),
  /** The only people who receive the event. Everyone in the room when absent. */
  recipients: z.array(z.string()).optional(),
  /** People who lost access. Their tokens issued up to `issuedAt` stop working too. */
  disconnect: z.union([z.literal("everyone"), z.array(z.string())]).optional(),
  issuedAt: z.number(),
});

export type RoomCommand = z.infer<typeof roomCommandSchema>;

/** Which room a client asks to join. */
export const joinRoomSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("workspace"), workspaceId: z.string().min(1) }),
  z.object({ type: z.literal("channel"), channelId: z.string().min(1) }),
]);

export type JoinRoom = z.infer<typeof joinRoomSchema>;

/** WebSocket close code for people who lost access. They must not reconnect. */
export const ACCESS_REVOKED_CODE = 4003;
/** WebSocket close code for connections due a new access check. */
export const REAUTHENTICATE_CODE = 4001;
