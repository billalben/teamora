import { Loader2Icon, XIcon } from "lucide-react";
import { AttachmentImage } from "@/components/ui/attachment-image";
import { Button } from "@/components/ui/button";

type AttachmentChipProps = {
  url: string;
  fileName?: string;
  /** Absent while the image is uploading. */
  onRemove?: () => void;
};

export function AttachmentChip({ url, fileName, onRemove }: AttachmentChipProps) {
  return (
    <div className="relative size-16">
      <div className="relative size-full overflow-hidden rounded-md border bg-muted">
        <AttachmentImage
          src={url}
          fileName={fileName}
          alt={fileName ?? "Attached image"}
          fill
          className="object-cover"
        />

        {!onRemove && (
          <div role="status" className="absolute inset-0 grid place-items-center bg-background/70">
            <Loader2Icon aria-hidden className="size-5 animate-spin" />
            <span className="sr-only">Uploading image…</span>
          </div>
        )}
      </div>

      {onRemove && (
        <Button
          type="button"
          variant="outline"
          onClick={onRemove}
          aria-label="Remove image"
          className="absolute -top-2 -right-2 size-6 rounded-full bg-background p-0 dark:bg-background dark:hover:bg-muted"
        >
          <XIcon className="size-3.5" />
        </Button>
      )}
    </div>
  );
}
