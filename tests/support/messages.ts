import type { Message } from "@/schemas/message";

/** A message as the client receives it. */
export const createMessage = (id: string, overrides: Partial<Message> = {}): Message => ({
  id,
  channelId: "channel-1",
  threadId: null,
  content: { type: "doc" },
  imageUrl: null,
  createdAt: new Date(2026, 0, 15, 12),
  editedAt: null,
  deletedAt: null,
  pinnedAt: null,
  canRestore: false,
  author: { id: "user-1", name: "Mia", image: null },
  reactions: [],
  replyCount: 0,
  ...overrides,
});
