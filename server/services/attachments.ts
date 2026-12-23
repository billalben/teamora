import { utapi } from "@/server/uploadthing";

/** Best effort: the change that made these files unnecessary is already saved. */
export async function deleteFiles(attachments: ({ key: string } | null)[]) {
  const keys = attachments.flatMap((attachment) => attachment?.key ?? []);

  if (keys.length === 0) return;

  try {
    await utapi.deleteFiles(keys);
  } catch (error) {
    console.error("[attachments] failed to delete files", error);
  }
}
