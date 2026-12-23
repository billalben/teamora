import type { StagedAttachment } from "@/lib/query/outbox";
import { EMPTY_RICH_TEXT, isMessageEmpty, messageContentSchema, type RichText } from "@/schemas/message";

export type Draft = { content: RichText; attachment: StagedAttachment | null };

export const EMPTY_DRAFT: Draft = { content: EMPTY_RICH_TEXT, attachment: null };

type DraftOwner = { userId: string; channelId: string; threadId?: string | null };

/** Includes the user, so accounts sharing a browser never see each other's drafts. */
export function draftKey({ userId, channelId, threadId }: DraftOwner) {
  return `teamora:draft:${userId}:${threadId ?? channelId}`;
}

export function loadDraft(key: string): Draft {
  try {
    const { content, attachment } = JSON.parse(window.localStorage.getItem(key) ?? "null") ?? EMPTY_DRAFT;

    return { content: messageContentSchema.parse(content), attachment: attachment ?? null };
  } catch {
    return EMPTY_DRAFT;
  }
}

export function saveDraft(key: string, draft: Draft) {
  try {
    if (isMessageEmpty({ content: draft.content, hasImage: !!draft.attachment })) {
      window.localStorage.removeItem(key);
    } else {
      window.localStorage.setItem(key, JSON.stringify(draft));
    }
  } catch {
    // Storage is full or blocked: the draft still lives in the open composer.
  }
}

/** Puts one draft in front of another, keeping whatever was already typed. */
export function mergeDrafts(first: Draft, second: Draft): Draft {
  const isSecondEmpty = isMessageEmpty({ content: second.content, hasImage: false });

  return {
    content: isSecondEmpty
      ? first.content
      : { type: "doc", content: [...(first.content.content ?? []), ...(second.content.content ?? [])] },
    attachment: first.attachment ?? second.attachment,
  };
}

const listeners = new Map<string, (draft: Draft) => void>();

/** Hands a failed message back to its composer. */
export function returnToComposer(key: string, draft: Draft) {
  const restore = listeners.get(key);

  if (restore) restore(draft);
  else saveDraft(key, mergeDrafts(draft, loadDraft(key)));
}

export function onReturnToComposer(key: string, restore: (draft: Draft) => void) {
  listeners.set(key, restore);

  return () => {
    if (listeners.get(key) === restore) listeners.delete(key);
  };
}
