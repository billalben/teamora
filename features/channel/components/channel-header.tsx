import { Skeleton } from "@/components/ui/skeleton";
import { PinnedMessages } from "@/features/message/components/pinned-messages";
import { ChannelMenu } from "./channel-menu";
import { ChannelsTrigger } from "./channels-trigger";

type ChannelHeaderProps = {
  channelId: string;
  /** Absent while it loads. */
  channel?: { name: string; isAdmin: boolean };
};

export function ChannelHeader({ channelId, channel }: ChannelHeaderProps) {
  return (
    <header className="flex h-14 shrink-0 items-center gap-1 border-b px-3">
      <ChannelsTrigger className="shrink-0" />

      {channel ? (
        <h1 className="flex min-w-0">
          <ChannelMenu channelId={channelId} channelName={channel.name} isAdmin={channel.isAdmin} />
        </h1>
      ) : (
        <Skeleton className="h-5 w-32" />
      )}

      <div className="ml-auto">
        <PinnedMessages channelId={channelId} />
      </div>
    </header>
  );
}
