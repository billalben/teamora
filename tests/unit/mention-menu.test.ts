import { beforeEach, describe, expect, it, vi } from "vitest";
import { createMentionMenu, matchPeople } from "@/features/message/lib/mention-menu";

const person = (id: string, name: string) => ({ id, name, image: null });
const MAYA = person("1", "Maya Chen");
const THEO = person("2", "Theo Martins");
const MARTA = person("3", "Marta Ruiz");

it("matches the start of any part of a name", () => {
  const people = [MAYA, THEO, MARTA];

  expect(matchPeople(people, "")).toEqual(people);
  expect(matchPeople(people, "ma")).toEqual(people);
  expect(matchPeople(people, "CHEN")).toEqual([MAYA]);
  expect(matchPeople(people, "eo")).toEqual([]);
});

describe("keyboard", () => {
  const insert = vi.fn();
  const press = (key: string, shiftKey = false) => menu.handleKey({ key, shiftKey } as KeyboardEvent);
  let menu: ReturnType<typeof createMentionMenu>;

  const type = (query: string) => menu.suggestion.render().onUpdate({ query, command: insert });

  beforeEach(() => {
    insert.mockClear();
    menu = createMentionMenu();
    menu.setPeople([MAYA, THEO]);
  });

  it("moves through people and picks one", () => {
    type("");
    expect(press("ArrowUp")).toBe(true);
    expect(press("Enter")).toBe(true);

    expect(insert).toHaveBeenCalledExactlyOnceWith({ id: THEO.id, label: THEO.name });
  });

  it("leaves keys alone when nobody matches or the menu is closed", () => {
    expect(press("Enter")).toBe(false);
    type("zzz");
    expect(press("Enter")).toBe(false);
    type("ma");
    expect(press("Enter", true)).toBe(false);
    menu.suggestion.render().onExit();
    expect(press("Enter")).toBe(false);
  });

  it("shows people who load after typing started", () => {
    menu.setPeople([]);
    type("ma");
    menu.setPeople([MAYA]);

    expect(menu.getState().people).toEqual([MAYA]);
  });
});
