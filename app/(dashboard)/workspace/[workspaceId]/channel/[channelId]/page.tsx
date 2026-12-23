import { ChannelView } from "@/features/channel/components/channel-view";
import { orpc } from "@/lib/orpc";
import { getQueryClient, HydrateClient } from "@/lib/query/hydration";

type ChannelPageProps = {
  params: Promise<{ channelId: string }>;
};

export default async function ChannelPage({ params }: ChannelPageProps) {
  const { channelId } = await params;
  const queryClient = getQueryClient();

  // Without access this stays empty, and the view sends the user elsewhere.
  await queryClient.prefetchQuery(orpc.channel.get.queryOptions({ input: { channelId } }));

  return (
    <HydrateClient client={queryClient}>
      <ChannelView channelId={channelId} />
    </HydrateClient>
  );
}
