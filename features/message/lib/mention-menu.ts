import type { MentionOptions } from "@tiptap/extension-mention";
import type { PublicUser } from "@/schemas/user";

const MAX_SHOWN = 6;

type Suggestion = { query: string; insert: (attributes: { id: string; label: string }) => void };

export type MentionMenuState = { people: PublicUser[]; highlighted: number };

const CLOSED: MentionMenuState = { people: [], highlighted: 0 };

/** People whose first or last name starts with what was typed. */
export function matchPeople(people: PublicUser[], query: string) {
  const start = query.toLowerCase();

  return people.filter(({ name }) => [name, ...name.split(/\s+/)].some((part) => part.toLowerCase().startsWith(start)));
}

/**
 * The people suggested after "@". It lives outside React because the editor
 * asks for it while handling a key, before anything renders.
 */
export function createMentionMenu() {
  const listeners = new Set<() => void>();
  let everyone: PublicUser[] = [];
  let suggestion: Suggestion | null = null;
  let state = CLOSED;

  const setState = (next: MentionMenuState) => {
    state = next;
    for (const listener of listeners) listener();
  };

  const update = () => {
    const people = suggestion ? matchPeople(everyone, suggestion.query).slice(0, MAX_SHOWN) : [];

    setState(people.length > 0 ? { people, highlighted: 0 } : CLOSED);
  };

  const open = ({ query, command }: { query: string; command: Suggestion["insert"] }) => {
    suggestion = { query, insert: command };
    update();
  };

  const select = ({ id, name }: PublicUser) => suggestion?.insert({ id, label: name });

  return {
    getState: () => state,

    subscribe(listener: () => void) {
      listeners.add(listener);

      return () => void listeners.delete(listener);
    },

    setPeople(people: PublicUser[]) {
      everyone = people;
      update();
    },

    select,

    highlight: (highlighted: number) => setState({ ...state, highlighted }),

    /** Returns true when the key was meant for the menu. */
    handleKey(event: KeyboardEvent) {
      const { people, highlighted } = state;
      const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];

      if (people.length === 0) return false;

      if (step) {
        setState({ people, highlighted: (highlighted + step + people.length) % people.length });
        return true;
      }

      if ((event.key === "Enter" || event.key === "Tab") && !event.shiftKey) {
        select(people[highlighted]);
        return true;
      }

      return false;
    },

    suggestion: {
      render: () => ({
        onStart: open,
        onUpdate: open,
        onExit: () => {
          suggestion = null;
          update();
        },
      }),
    } satisfies MentionOptions<PublicUser>["suggestion"],
  };
}

export type MentionMenu = ReturnType<typeof createMentionMenu>;
