import { z } from "zod";
import { requiredAuthMiddleware } from "@/server/middlewares/auth";
import { base } from "@/server/middlewares/base";
import { standardSecurityMiddleware, writeSecurityMiddleware } from "@/server/middlewares/security";
import { prisma } from "@/server/prisma";
import { deleteFiles } from "@/server/services/attachments";

export const deleteUpload = base
  .use(requiredAuthMiddleware)
  .use(standardSecurityMiddleware)
  .use(writeSecurityMiddleware)
  .route({
    method: "DELETE",
    path: "/attachments/:attachmentId",
    summary: "Delete Staged Upload",
    description: "Delete your own upload before it is sent. Sent images are removed by editing the message.",
    tags: ["Attachment"],
  })
  .input(z.object({ attachmentId: z.string().min(1) }))
  .output(z.void())
  .handler(async ({ context, input, errors }) => {
    const staged = { id: input.attachmentId, uploaderId: context.user.id, messageId: null };
    const attachment = await prisma.attachment.findFirst({ where: staged, select: { key: true } });
    const deleted = await prisma.attachment.deleteMany({ where: staged });

    if (!attachment || deleted.count === 0) {
      throw errors.NOT_FOUND();
    }

    await deleteFiles([attachment]);
  });
