import { Skeleton } from "@/components/ui/skeleton";

const LINE_WIDTHS = ["w-2/3", "w-1/2", "w-3/4", "w-2/5", "w-3/5"];

export function MessageListSkeleton() {
  return (
    <div role="status" className="flex h-full flex-col justify-end gap-6 overflow-hidden px-4 pb-4">
      <span className="sr-only">Loading messages…</span>

      {LINE_WIDTHS.map((width) => (
        <div key={width} className="flex gap-3">
          <Skeleton className="size-8 shrink-0 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-3.5 w-28" />
            <Skeleton className={`h-3.5 ${width}`} />
          </div>
        </div>
      ))}
    </div>
  );
}
