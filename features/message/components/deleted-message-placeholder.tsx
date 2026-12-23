import type { Message } from "@/schemas/message";
import { UndoDeleteButton } from "./undo-delete-button";

type DeletedMessagePlaceholderProps = {
  message: Message;
  canUndo: boolean;
};

export function DeletedMessagePlaceholder({ message, canUndo }: DeletedMessagePlaceholderProps) {
  return (
    <div className="flex items-center gap-2 text-sm italic text-muted-foreground">
      <span>This message has been deleted.</span>
      {canUndo && <UndoDeleteButton message={message} />}
    </div>
  );
}
