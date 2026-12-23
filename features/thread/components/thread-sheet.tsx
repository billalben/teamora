import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useThread } from "@/features/thread/hooks/use-thread";
import { ThreadPanel } from "./thread-panel";

export function ThreadSheet() {
  const { threadId, closeThread } = useThread();

  return (
    <Sheet
      open={threadId !== null}
      onOpenChange={(open) => {
        if (!open) closeThread();
      }}
    >
      <SheetContent side="right" showCloseButton={false} className="gap-0 p-0 data-[side=right]:w-full sm:max-w-md">
        <SheetHeader className="sr-only">
          <SheetTitle>Thread</SheetTitle>
          <SheetDescription>Replies to the selected message.</SheetDescription>
        </SheetHeader>

        <ThreadPanel />
      </SheetContent>
    </Sheet>
  );
}
