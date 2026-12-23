import { Loader2Icon } from "lucide-react";

export default function Loading() {
  return (
    <div role="status" className="grid h-dvh place-content-center justify-items-center gap-3 text-muted-foreground">
      <Loader2Icon aria-hidden className="size-6 animate-spin text-primary" />
      <p className="text-sm">Loading workspace…</p>
    </div>
  );
}
