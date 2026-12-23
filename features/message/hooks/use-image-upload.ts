"use client";

import { useState } from "react";
import { toast } from "sonner";
import type { StagedAttachment } from "@/lib/query/outbox";
import { useUploadThing } from "@/lib/uploadthing";

const MAX_IMAGE_BYTES = 1024 * 1024;

/** Uploads a picked, pasted or dropped image, with a preview while it runs. */
export function useImageUpload(onUploaded: (attachment: StagedAttachment) => void) {
  const [preview, setPreview] = useState<{ url: string; name: string } | null>(null);

  const { startUpload } = useUploadThing("imageUploader", {
    onClientUploadComplete: ([file]) => {
      if (file) onUploaded({ id: file.serverData.attachmentId, url: file.ufsUrl, name: file.name });
    },
    onUploadError: (error) => {
      toast.error(error.message || "We couldn't upload this image. Please try again.");
    },
  });

  const uploadImage = async (file: File) => {
    if (!file.type.startsWith("image/")) {
      toast.error("Only images can be attached.");
      return;
    }

    if (file.size > MAX_IMAGE_BYTES) {
      toast.error("Images can be up to 1 MB.");
      return;
    }

    const url = URL.createObjectURL(file);

    setPreview({ url, name: file.name });
    await startUpload([file]);
    setPreview(null);
    URL.revokeObjectURL(url);
  };

  return { uploadImage, preview };
}
