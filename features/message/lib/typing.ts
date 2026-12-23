/** How often to repeat it while someone types. */
export const TYPING_INTERVAL_MS = 3_000;
/** How long it lasts, so a pause or one lost repeat doesn't make it flicker. */
export const TYPING_LIFETIME_MS = 6_000;

export type Typist = { userId: string; threadId: string | null; expiresAt: number };

type Conversation = Pick<Typist, "userId" | "threadId">;

export function stopTyping(typists: Typist[], { userId, threadId }: Conversation) {
  const others = typists.filter((typist) => typist.userId !== userId || typist.threadId !== threadId);

  return others.length < typists.length ? others : typists;
}

export function startTyping(typists: Typist[], conversation: Conversation, now: number) {
  return [...stopTyping(typists, conversation), { ...conversation, expiresAt: now + TYPING_LIFETIME_MS }];
}

export function describeTyping(names: string[]) {
  if (names.length === 0) return null;
  if (names.length === 1) return `${names[0]} is typing…`;
  if (names.length === 2) return `${names[0]} and ${names[1]} are typing…`;

  return "Several people are typing…";
}
