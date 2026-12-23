"use client";

import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useCurrentUser } from "@/features/auth/providers/current-user-provider";
import { createMentionMenu } from "@/features/message/lib/mention-menu";
import { orpc } from "@/lib/orpc";

/** Suggests the other people who can read this channel. */
export function useMentionMenu(channelId: string) {
  const { id: currentUserId } = useCurrentUser();
  const [menu] = useState(createMentionMenu);
  const { data: audience } = useQuery(orpc.channel.audience.queryOptions({ input: { channelId } }));

  useEffect(() => {
    menu.setPeople(audience?.filter(({ id }) => id !== currentUserId) ?? []);
  }, [menu, audience, currentUserId]);

  return menu;
}
