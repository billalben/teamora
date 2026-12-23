import { createUploadthing, type FileRouter } from "uploadthing/next";
import { UploadThingError } from "uploadthing/server";
import { prisma } from "@/server/prisma";
import { getCurrentUser } from "@/server/session";

const f = createUploadthing();

// FileRouter for your app, can contain multiple FileRoutes
export const ourFileRouter = {
  // Define as many FileRoutes as you like, each with a unique routeSlug
  imageUploader: f({
    image: {
      maxFileSize: "1MB",
      maxFileCount: 1,
    },
  })
    .middleware(async () => {
      const user = await getCurrentUser();

      if (!user) throw new UploadThingError("Unauthorized");

      return { userId: user.id };
    })
    .onUploadComplete(async ({ metadata, file }) => {
      const attachment = await prisma.attachment.create({
        data: { key: file.key, url: file.ufsUrl, uploaderId: metadata.userId },
        select: { id: true },
      });

      // Sent to the client-side `onClientUploadComplete` callback.
      return { attachmentId: attachment.id };
    }),
} satisfies FileRouter;

export type OurFileRouter = typeof ourFileRouter;
