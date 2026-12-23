"use client";

import { Fragment, type KeyboardEvent, useMemo } from "react";
import { groupMessages } from "@/features/message/lib/group-messages";
import type { OutgoingMessage } from "@/lib/query/outbox";
import type { Message } from "@/schemas/message";
import { MessageRow } from "./message-row";
import { DaySeparator } from "./message-time";

type MessageItemsProps = {
  /** From oldest to newest. */
  messages: (Message | OutgoingMessage)[];
  /** The message shown before these, such as a thread's first one. */
  previous?: Message;
  onOpenThread?: (messageId: string) => void;
};

/** Messages grouped by day and author. The arrow keys move between them. */
export function MessageItems({ messages, previous, onOpenThread }: MessageItemsProps) {
  const items = useMemo(() => groupMessages(messages, previous), [messages, previous]);

  return (
    <div onKeyDown={moveBetweenRows}>
      {items.map(({ message, startsDay, startsGroup }, index) => (
        <Fragment key={message.id}>
          {startsDay && <DaySeparator date={message.createdAt} />}

          <MessageRow
            message={message}
            showAuthor={startsGroup}
            isTabStop={index === items.length - 1}
            onOpenThread={onOpenThread}
          />
        </Fragment>
      ))}
    </div>
  );
}

function moveBetweenRows(event: KeyboardEvent<HTMLElement>) {
  const step = { ArrowUp: -1, ArrowDown: 1 }[event.key];
  const row = event.target as HTMLElement;

  // Only from a row itself, so arrows still work in menus and the editor.
  if (!step || !row.dataset.messageId) return;

  const rows = [...event.currentTarget.querySelectorAll<HTMLElement>("[data-message-id]")];
  const next = rows[rows.indexOf(row) + step];

  event.preventDefault();
  next?.focus();
  next?.scrollIntoView({ block: "nearest" });
}
