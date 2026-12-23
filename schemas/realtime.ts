import { z } from "zod";
import { messageSchema, reactionSchema } from "./message";
import { publicUserSchema } from "./user";

export const PresenceMessageSchema = z.union([
  z.object({ type: z.literal("add-user"), payload: publicUserSchema }),
  z.object({ type: z.literal("remove-user"), payload: z.object({ id: z.string() }) }),
  z.object({ type: z.literal("presence"), payload: z.object({ users: z.array(publicUserSchema) }) }),
]);

const messagePayload = z.object({ message: messageSchema });
const userPayload = z.object({ userId: z.string() });
const channelPayload = z.object({ channelId: z.string() });

export const RealtimeEventSchema = z.discriminatedUnion("type", [
  // Channel room. Threads share it: a reply is a message with `threadId` set.
  z.object({ type: z.literal("message:created"), payload: messagePayload }),
  z.object({ type: z.literal("message:updated"), payload: messagePayload }),
  z.object({ type: z.literal("message:deleted"), payload: messagePayload }),
  z.object({ type: z.literal("message:restored"), payload: messagePayload }),
  z.object({
    type: z.literal("reaction:updated"),
    payload: z.object({
      messageId: z.string(),
      threadId: z.string().nullable(),
      reactions: z.array(reactionSchema),
    }),
  }),

  // Workspace room: membership, workspace and channel changes.
  z.object({ type: z.literal("member:joined"), payload: userPayload }),
  z.object({ type: z.literal("member:updated"), payload: userPayload }),
  z.object({ type: z.literal("member:left"), payload: userPayload }),
  z.object({ type: z.literal("member:removed"), payload: userPayload }),
  z.object({ type: z.literal("workspace:updated") }),
  z.object({ type: z.literal("workspace:deleted") }),
  z.object({ type: z.literal("channel:created"), payload: channelPayload }),
  z.object({ type: z.literal("channel:updated"), payload: channelPayload }),
  z.object({ type: z.literal("channel:deleted"), payload: channelPayload }),
  z.object({
    type: z.literal("channel:access:changed"),
    payload: z.object({ channelId: z.string(), userIds: z.array(z.string()) }),
  }),
]);

export type RealtimeEvent = z.infer<typeof RealtimeEventSchema>;
