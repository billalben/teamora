"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { useMentionCount } from "@/features/unread/hooks/use-unread";

const COUNT_PREFIX = /^\(\d+\) /;

/** Shows unread mentions in the browser tab. */
export function UnreadTitle() {
  const count = useMentionCount();
  const pathname = usePathname();

  // Next.js writes the title again when the page changes.
  useEffect(() => {
    const title = document.title.replace(COUNT_PREFIX, "");

    document.title = count > 0 ? `(${count}) ${title}` : title;

    return () => {
      document.title = document.title.replace(COUNT_PREFIX, "");
    };
  }, [count, pathname]);

  return null;
}
