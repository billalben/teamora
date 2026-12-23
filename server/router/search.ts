import { Prisma } from "@/lib/generated/prisma/client";
import { toSearchWords } from "@/lib/search-words";
import { searchMessagesSchema, searchResultsSchema } from "@/schemas/search";
import { requiredAuthMiddleware } from "@/server/middlewares/auth";
import { base } from "@/server/middlewares/base";
import { readSecurityMiddleware, standardSecurityMiddleware } from "@/server/middlewares/security";
import { requiredWorkspaceMiddleware } from "@/server/middlewares/workspace";
import { prisma } from "@/server/prisma";
import { accessibleChannels } from "@/server/services/channel-access";
import { messageSelect, toMessage } from "@/server/services/messages";

const MAX_RESULTS = 30;

export const searchMessages = base
  .use(requiredAuthMiddleware)
  .use(standardSecurityMiddleware)
  .use(readSecurityMiddleware)
  .route({
    method: "GET",
    path: "/workspaces/:workspaceId/search",
    summary: "Search Messages",
    description: "Finds messages and replies in the channels the user can access.",
    tags: ["Search"],
  })
  .input(searchMessagesSchema)
  .use(requiredWorkspaceMiddleware)
  .output(searchResultsSchema)
  .handler(async ({ context, input }) => {
    // The channel filter only narrows what the user may see, so an unknown one finds nothing.
    const channels = await prisma.channel.findMany({
      where: { AND: [accessibleChannels(context.workspace.id, context.membership), { id: input.channelId }] },
      select: { id: true, name: true },
    });

    // Words only hold letters and digits, so they need no escaping.
    const words = toSearchWords(input.query)
      .map((word) => `'${word}':*`)
      .join(" & ");

    const found = await prisma.$queryRaw<{ id: string }[]>`
      SELECT "id"
      FROM "Message"
      WHERE "channelId" = ANY(${channels.map(({ id }) => id)})
        AND "deletedAt" IS NULL
        ${words ? Prisma.sql`AND array_to_tsvector("searchWords") @@ ${words}::tsquery` : Prisma.empty}
        ${input.authorId ? Prisma.sql`AND "authorId" = ${input.authorId}` : Prisma.empty}
      ORDER BY "createdAt" DESC, "id" DESC
      LIMIT ${MAX_RESULTS + 1}
    `;

    const messages = await prisma.message.findMany({
      where: { id: { in: found.slice(0, MAX_RESULTS).map(({ id }) => id) } },
      select: messageSelect,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    });
    const names = new Map(channels.map(({ id, name }) => [id, name]));

    return {
      results: messages.map((message) => ({
        message: toMessage(message),
        channelName: names.get(message.channelId)!,
      })),
      hasMore: found.length > MAX_RESULTS,
    };
  });
