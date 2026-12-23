import { cn } from "@/lib/utils";

export function OnlineStatus({ isOnline }: { isOnline: boolean }) {
  return (
    <span
      className={cn(
        "absolute right-0 bottom-0 size-3 rounded-full border-2 border-background",
        isOnline ? "bg-green-500" : "bg-gray-400"
      )}
    />
  );
}
