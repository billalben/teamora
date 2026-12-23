import type { Editor } from "@tiptap/react";
import { useEffect, useId, useSyncExternalStore } from "react";
import { UserAvatar } from "@/components/user-avatar";
import type { MentionMenu } from "@/features/message/lib/mention-menu";
import { cn } from "@/lib/utils";

/** The focus stays in the editor, which points screen readers at the highlighted person. */
export function MentionList({ menu, editor }: { menu: MentionMenu; editor: Editor }) {
  const listId = useId();
  const { people, highlighted } = useSyncExternalStore(menu.subscribe, menu.getState, menu.getState);
  const isOpen = people.length > 0;
  const activeId = isOpen ? `${listId}-${people[highlighted].id}` : null;

  useEffect(() => {
    const element = editor.view.dom;
    if (!activeId) return;

    element.setAttribute("aria-controls", listId);
    element.setAttribute("aria-activedescendant", activeId);

    return () => {
      element.removeAttribute("aria-controls");
      element.removeAttribute("aria-activedescendant");
    };
  }, [editor, listId, activeId]);

  if (!isOpen) return null;

  return (
    <ul
      id={listId}
      role="listbox"
      aria-label="People to mention"
      className="absolute bottom-full left-0 z-20 mb-1 w-full max-w-72 rounded-lg border bg-popover p-1 text-popover-foreground shadow-md"
    >
      {people.map((person, index) => (
        <li
          key={person.id}
          id={`${listId}-${person.id}`}
          role="option"
          aria-selected={index === highlighted}
          className={cn(
            "flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm pointer-coarse:py-2.5",
            index === highlighted && "bg-accent text-accent-foreground"
          )}
          onPointerMove={() => {
            if (index !== highlighted) menu.highlight(index);
          }}
          // Clicking would take the focus out of the editor first.
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => menu.select(person)}
        >
          <UserAvatar user={person} className="size-6" />
          <span className="truncate">{person.name}</span>
        </li>
      ))}
    </ul>
  );
}
