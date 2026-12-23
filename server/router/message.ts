import { z } from "zod";
import type { Prisma } from "@/lib/generated/prisma/client";
import { getUploadThingFileKey } from "@/lib/image";
import {
  createMessageSchema,
  isMessageEmpty,
  messageIdSchema,
  messageSchema,
  reactionSchema,
  type RichText,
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
import { getAccessibleMessage, getChannelAccess } from "@/server/services/channel-access";
import { messageSelect, toMessage } from "@/server/services/messages";
import { utapi } from "@/server/uploadthing";

const NO_CHANNEL_ACCESS = "This channel doesn't exist or you don't have access to it.";

const readBase = base.use(requiredAuthMiddleware).use(standardSecurityMiddleware).use(readSecurityMiddleware);
const writeBase = base.use(requiredAuthMiddleware).use(standardSecurityMiddleware).use(writeSecurityMiddleware);

const toJson = (content: RichText) => content as Prisma.InputJsonObject;

/** Best effort: the message change has already succeeded. */
async function deleteUploadedImage(imageUrl: string) {
  const fileKey = getUploadThingFileKey(imageUrl);

  if (!fileKey) return;

  try {
    await utapi.deleteFiles(fileKey);
  } catch (error) {
    console.error("[message] failed to delete image", error);
  }
}

export const createMessage = writeBase
  .route({ method: "POST", path: "/messages", summary: "Create Message", tags: ["Message"] })
  .input(createMessageSchema)
  .output(messageSchema)
  .handler(async ({ input, context, errors }) => {
    if (!(await getChannelAccess(context.user.id, input.channelId))) {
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

    const message = await prisma.message.create({
      data: {
        content: toJson(input.content),
        imageUrl: input.imageUrl,
        channelId: input.channelId,
        threadId: input.threadId,
        authorId: context.user.id,
      },
      select: messageSelect,
    });

    return toMessage(message);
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

    const imageUrl = input.imageUrl === undefined ? message.imageUrl : input.imageUrl;

    if (isMessageEmpty({ content: input.content, imageUrl })) {
      throw errors.BAD_REQUEST({ message: "Message cannot be empty." });
    }

    const updated = await prisma.message.update({
      where: { id: message.id },
      data: {
        imageUrl,
        content: toJson(input.content),
        editedAt: new Date(),
      },
      select: messageSelect,
    });

    if (message.imageUrl && message.imageUrl !== updated.imageUrl) {
      await deleteUploadedImage(message.imageUrl);
    }

    return toMessage(updated);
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

    const deleted = await prisma.message.update({
      where: { id: message.id },
      data: { deletedAt: new Date(), imageUrl: null },
      select: messageSelect,
    });

    if (message.imageUrl) {
      await deleteUploadedImage(message.imageUrl);
    }

    return toMessage(deleted);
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

    const restored = await prisma.message.update({
      where: { id: message.id },
      data: { deletedAt: null },
      select: messageSelect,
    });

    return toMessage(restored);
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

    return { messageId: message.id, reactions };
  });
