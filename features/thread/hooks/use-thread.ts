"use client";

import { useSearchParams } from "next/navigation";
import { MESSAGE_PARAM, THREAD_PARAM } from "@/features/message/lib/message-link";

/** The open thread lives in the URL, so refreshing, Back and shared links all work. */
export function useThread() {
  return { threadId: useSearchParams().get(THREAD_PARAM), openThread, closeThread };
}

function openThread(messageId: string) {
  navigate((params) => {
    params.set(THREAD_PARAM, messageId);
    params.delete(MESSAGE_PARAM);
  });
}

function closeThread() {
  navigate((params) => {
    params.delete(THREAD_PARAM);
    params.delete(MESSAGE_PARAM);
  });
}

/** Next.js follows the history API, which avoids asking the server for the page again. */
function navigate(change: (params: URLSearchParams) => void) {
  const url = new URL(window.location.href);
  const before = url.search;

  change(url.searchParams);
  if (url.search !== before) window.history.pushState(null, "", url);
}
