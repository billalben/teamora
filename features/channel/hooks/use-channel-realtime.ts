"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRealtimeRoom } from "@/features/realtime/hooks/use-realtime-room";
import { orpc } from "@/lib/orpc";
import { addMessage, setMessage, updateMessage } from "@/lib/query/message-cache";
import { messageListInfiniteKey } from "@/lib/query/message-keys";

/** Applies other people's messages, replies and reactions to the cache. */
export function useChannelRealtime(channelId: string) {
  const queryClient = useQueryClient();

  useRealtimeRoom(
    { type: "channel", channelId },
    {
      onConnect() {
        // Covers anything sent between loading the messages and connecting.
        void queryClient.invalidateQueries({ queryKey: messageListInfiniteKey(channelId) });
        void queryClient.invalidateQueries({ queryKey: orpc.message.thread.list.key() });
      },

      onEvent(event) {
        switch (event.type) {
          case "message:created":
            addMessage(queryClient, event.payload.message);
            break;

          case "message:updated":
            setMessage(queryClient, event.payload.message);
            break;

          case "reaction:updated": {
            const { messageId, threadId, reactions } = event.payload;

            updateMessage(queryClient, { id: messageId, channelId, threadId }, (message) => ({
              ...message,
              reactions,
            }));
            break;
          }
        }
      },
    }
  );
}
