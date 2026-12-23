import { z } from "zod";
import { Prisma } from "@/lib/generated/prisma/client";
import { channelRoom, workspaceRoom } from "@/lib/realtime/rooms";
import { isRichTextEmpty } from "@/lib/rich-text/is-empty";
import { collectMentions } from "@/lib/rich-text/mentions";
import { channelIdSchema } from "@/schemas/channel";
import {
  createMessageSchema,
  isMessageEmpty,
  type Message,
  messageIdSchema,
  messageSchema,
  reactionSchema,
  type RichText,
  pinMessageSchema,
  toggleMessageReactionSchema,
  updateMessageSchema,
} from "@/schemas/message";
import { requiredAuthMiddleware } from "@/server/middlewares/auth";
import { base } from "@/server/middlewares/base";
import {
  readSecurityMiddleware,
  standardSecurityMiddleware,
  writeSecurityMiddleware,
} from "@/server/middlewares/security";
import { prisma } from "@/server/prisma";
import { deleteFiles } from "@/server/services/attachments";
import { getAccessibleMessage, getChannelAccess, listChannelAudience } from "@/server/services/channel-access";
import { messageSelect, toContentColumns, toMessage } from "@/server/services/messages";
import { notifyRoom, notifyUnreadChanged } from "@/server/services/realtime";

const MAX_PINS = 50;
const NO_CHANNEL_ACCESS = "This channel doesn't exist or you don't have access to it.";

const readBase = base.use(requiredAuthMiddleware).use(standardSecurityMiddleware).use(readSecurityMiddleware);
const writeBase = base.use(requiredAuthMiddleware).use(standardSecurityMiddleware).use(writeSecurityMiddleware);

/** Deletes, edits, restores and pins all reach clients as the message's new state. */
function notifyMessage(type: "message:created" | "message:updated", message: Message) {
  return notifyRoom(channelRoom(message.channelId), { event: { type, payload: { message } } });
}

/** Only people who can open the channel are mentioned, whoever the content names. */
function getMentionedIds(content: RichText, authorId: string, audience: { id: string }[]) {
  const named = new Set(collectMentions(content).map(({ id }) => id));

  return audience.map(({ id }) => id).filter((id) => id !== authorId && named.has(id));
}

async function listMentionedIds(messageId: string) {
  const mentions = await prisma.messageMention.findMany({ where: { messageId }, select: { userId: true } });

  return mentions.map(({ userId }) => userId);
}

type DeletableMessage = { id: string; threadId: string | null; channel: { id: string; workspaceId: string } };

/** Deleting or restoring changes the counts of everyone who may not have read the message. */
async function notifyCountsChanged({ id, threadId, channel }: DeletableMessage) {
  const recipients = threadId ? await listMentionedIds(id) : (await listChannelAudience(channel)).map(({ id }) => id);

  await notifyUnreadChanged(channel.workspaceId, recipients);
}

function isMissingAttachment(error: unknown) {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025";
}

export const createMessage = writeBase
  .route({ method: "POST", path: "/messages", summary: "Create Message", tags: ["Message"] })
  .input(createMessageSchema)
  .output(messageSchema)
  .handler(async ({ input, context, errors }) => {
    const access = await getChannelAccess(context.user.id, input.channelId);

    if (!access) {
      throw errors.NOT_FOUND({ message: NO_CHANNEL_ACCESS });
    }

    if (input.threadId) {
      const parent = await prisma.message.findUnique({
        where: { id: input.threadId },
        select: { channelId: true, threadId: true },
      });

      // Threads are one level deep and never span channels.
      if (!parent || parent.channelId !== input.channelId || parent.threadId !== null) {
        throw errors.NOT_FOUND();
      }
    }

    const audience = await listChannelAudience(access.channel);
    const mentionedIds = getMentionedIds(input.content, context.user.id, audience);

    try {
      const row = await prisma.message.create({
        data: {
          ...toContentColumns(input.content),
          channel: { connect: { id: input.channelId } },
          thread: input.threadId ? { connect: { id: input.threadId } } : undefined,
          author: { connect: { id: context.user.id } },
          // Matches only the sender's own upload, and only while it is unused.
          attachment: input.attachmentId
            ? { connect: { id: input.attachmentId, uploaderId: context.user.id, AND: { messageId: null } } }
            : undefined,
          mentions: { create: mentionedIds.map((userId) => ({ userId })) },
        },
        select: messageSelect,
      });
      const message = toMessage(row);

      await notifyMessage("message:created", message);

      if (!message.threadId) {
        await notifyRoom(workspaceRoom(access.channel.workspaceId), {
          event: {
            type: "message:posted",
            payload: { channelId: message.channelId, authorId: message.author.id, createdAt: message.createdAt },
          },
          recipients: audience.map(({ id }) => id),
        });
      }

      await notifyUnreadChanged(access.channel.workspaceId, mentionedIds);

      return message;
    } catch (error) {
      if (isMissingAttachment(error)) {
        throw errors.BAD_REQUEST({ message: "This image is no longer available. Please upload it again." });
      }

      throw error;
    }
  });

export const listMessages = readBase
  .route({ method: "GET", path: "/messages", summary: "List Messages", tags: ["Message"] })
  .input(
    z.object({
      channelId: z.string(),
      limit: z.number().min(1).max(50).optional().default(25),
      cursor: z.string().optional(),
    })
  )
  .output(z.object({ items: z.array(messageSchema), nextCursor: z.string().nullable() }))
  .handler(async ({ input, context, errors }) => {
    if (!(await getChannelAccess(context.user.id, input.channelId))) {
      throw errors.NOT_FOUND({ message: NO_CHANNEL_ACCESS });
    }

    const messages = await prisma.message.findMany({
      where: { channelId: input.channelId, threadId: null },
      select: messageSelect,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: input.limit + 1,
      ...(input.cursor ? { cursor: { id: input.cursor }, skip: 1 } : {}),
    });

    const items = messages.slice(0, input.limit);

    return {
      items: items.map(toMessage),
      // The cursor is the last item returned, since the next page skips it.
      nextCursor: messages.length > input.limit ? items[items.length - 1].id : null,
    };
  });

export const updateMessage = writeBase
  .route({ method: "PUT", path: "/messages/:messageId", summary: "Update Message", tags: ["Message"] })
  .input(updateMessageSchema)
  .output(messageSchema)
  .handler(async ({ input, context, errors }) => {
    const message = await getAccessibleMessage(context.user.id, input.messageId);

    if (!message) {
      throw errors.NOT_FOUND();
    }

    if (message.authorId !== context.user.id) {
      throw errors.FORBIDDEN({ message: "You can only edit your own messages." });
    }

    if (message.deletedAt) {
      throw errors.BAD_REQUEST({ message: "Restore this message before editing it." });
    }

    const removedAttachment = input.removeImage ? message.attachment : null;

    if (isMessageEmpty({ content: input.content, hasImage: !!message.attachment && !removedAttachment })) {
      throw errors.BAD_REQUEST({ message: "Message cannot be empty." });
    }

    const audience = await listChannelAudience(message.channel);
    const mentionedIds = getMentionedIds(input.content, context.user.id, audience);
    const previousIds = await listMentionedIds(message.id);

    const row = await prisma.message.update({
      where: { id: message.id },
      data: {
        ...toContentColumns(input.content),
        mentions: {
          deleteMany: { userId: { notIn: mentionedIds } },
          // People who were already mentioned keep their read state.
          createMany: { data: mentionedIds.map((userId) => ({ userId })), skipDuplicates: true },
        },
        editedAt: new Date(),
        attachment: removedAttachment ? { delete: true } : undefined,
      },
      select: messageSelect,
    });

    const updated = toMessage(row);

    const changedIds = [...new Set(previousIds).symmetricDifference(new Set(mentionedIds))];

    await Promise.all([
      notifyMessage("message:updated", updated),
      notifyUnreadChanged(message.channel.workspaceId, changedIds),
      deleteFiles([removedAttachment]),
    ]);

    return updated;
  });

export const deleteMessage = writeBase
  .route({
    method: "DELETE",
    path: "/messages/:messageId",
    summary: "Delete Message",
    description: "Soft-delete a message. The author can restore its text, but not its image.",
    tags: ["Message"],
  })
  .input(messageIdSchema)
  .output(messageSchema)
  .handler(async ({ input, context, errors }) => {
    const message = await getAccessibleMessage(context.user.id, input.messageId);

    if (!message) {
      throw errors.NOT_FOUND();
    }

    if (message.authorId !== context.user.id) {
      throw errors.FORBIDDEN({ message: "You can only delete your own messages." });
    }

    const row = await prisma.message.update({
      where: { id: message.id },
      data: { deletedAt: new Date(), pinnedAt: null, attachment: message.attachment ? { delete: true } : undefined },
      select: messageSelect,
    });

    const deleted = toMessage(row);

    await Promise.all([
      notifyMessage("message:updated", deleted),
      notifyCountsChanged(message),
      deleteFiles([message.attachment]),
    ]);

    return deleted;
  });

export const restoreMessage = writeBase
  .route({ method: "POST", path: "/messages/:messageId/restore", summary: "Restore Message", tags: ["Message"] })
  .input(messageIdSchema)
  .output(messageSchema)
  .handler(async ({ input, context, errors }) => {
    const message = await getAccessibleMessage(context.user.id, input.messageId);

    if (!message) {
      throw errors.NOT_FOUND();
    }

    if (message.authorId !== context.user.id) {
      throw errors.FORBIDDEN({ message: "You can only restore your own messages." });
    }

    if (isRichTextEmpty(message.content as RichText)) {
      throw errors.BAD_REQUEST({ message: "This message only had an image, which can't be restored." });
    }

    const row = await prisma.message.update({
      where: { id: message.id },
      data: { deletedAt: null },
      select: messageSelect,
    });

    const restored = toMessage(row);

    await Promise.all([notifyMessage("message:updated", restored), notifyCountsChanged(message)]);

    return restored;
  });

export const listThreadReplies = readBase
  .route({ method: "GET", path: "/messages/:messageId/thread", summary: "List Thread Replies", tags: ["Message"] })
  .input(messageIdSchema)
  .output(z.object({ parent: messageSchema, messages: z.array(messageSchema) }))
  .handler(async ({ input, context, errors }) => {
    if (!(await getAccessibleMessage(context.user.id, input.messageId))) {
      throw errors.NOT_FOUND();
    }

    const [parent, replies] = await Promise.all([
      prisma.message.findUniqueOrThrow({ where: { id: input.messageId }, select: messageSelect }),
      prisma.message.findMany({
        where: { threadId: input.messageId },
        select: messageSelect,
        orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      }),
    ]);

    return { parent: toMessage(parent), messages: replies.map(toMessage) };
  });

export const toggleMessageReaction = writeBase
  .route({
    method: "POST",
    path: "/messages/:messageId/reactions",
    summary: "Toggle Message Reaction",
    tags: ["Message"],
  })
  .input(toggleMessageReactionSchema)
  .output(z.object({ messageId: z.string(), reactions: z.array(reactionSchema) }))
  .handler(async ({ input, context, errors }) => {
    const message = await getAccessibleMessage(context.user.id, input.messageId);

    if (!message) {
      throw errors.NOT_FOUND();
    }

    if (message.deletedAt) {
      throw errors.BAD_REQUEST({ message: "You can't react to a deleted message." });
    }

    const reaction = { messageId: message.id, userId: context.user.id, emoji: input.emoji };
    const removed = await prisma.messageReaction.deleteMany({ where: reaction });

    if (removed.count === 0) {
      await prisma.messageReaction.createMany({ data: [reaction], skipDuplicates: true });
    }

    const reactions = await prisma.messageReaction.findMany({
      where: { messageId: message.id },
      select: { emoji: true, userId: true },
      orderBy: { createdAt: "asc" },
    });

    await notifyRoom(channelRoom(message.channelId), {
      event: { type: "reaction:updated", payload: { messageId: message.id, threadId: message.threadId, reactions } },
    });

    return { messageId: message.id, reactions };
  });

export const listPinnedMessages = readBase
  .route({
    method: "GET",
    path: "/channels/:channelId/pins",
    summary: "List Pinned Messages",
    description: "Messages and replies pinned to a channel, latest pin first.",
    tags: ["Message"],
  })
  .input(channelIdSchema)
  .output(z.array(messageSchema))
  .handler(async ({ input, context, errors }) => {
    if (!(await getChannelAccess(context.user.id, input.channelId))) {
      throw errors.NOT_FOUND({ message: NO_CHANNEL_ACCESS });
    }

    const messages = await prisma.message.findMany({
      where: { channelId: input.channelId, pinnedAt: { not: null } },
      select: messageSelect,
      orderBy: [{ pinnedAt: "desc" }, { id: "desc" }],
    });

    return messages.map(toMessage);
  });

export const pinMessage = writeBase
  .route({
    method: "PUT",
    path: "/messages/:messageId/pin",
    summary: "Pin Message",
    description: "Pins or unpins a message. Everyone who can read the channel may do it.",
    tags: ["Message"],
  })
  .input(pinMessageSchema)
  .output(messageSchema)
  .handler(async ({ input, context, errors }) => {
    const message = await getAccessibleMessage(context.user.id, input.messageId);

    if (!message) {
      throw errors.NOT_FOUND();
    }

    if (input.isPinned) {
      if (message.deletedAt) {
        throw errors.BAD_REQUEST({ message: "You can't pin a deleted message." });
      }

      const pins = await prisma.message.count({
        where: { channelId: message.channelId, pinnedAt: { not: null }, id: { not: message.id } },
      });

      if (pins >= MAX_PINS) {
        throw errors.BAD_REQUEST({ message: `A channel can have ${MAX_PINS} pinned messages. Unpin one first.` });
      }
    }

    const row = await prisma.message.update({
      where: { id: message.id },
      data: { pinnedAt: input.isPinned ? new Date() : null },
      select: messageSelect,
    });
    const updated = toMessage(row);

    await notifyMessage("message:updated", updated);

    return updated;
  });
