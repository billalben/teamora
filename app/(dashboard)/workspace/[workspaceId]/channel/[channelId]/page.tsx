import { ChannelView } from "@/features/channel/components/channel-view";

type ChannelPageProps = {
  params: Promise<{ channelId: string }>;
};

export default async function ChannelPage({ params }: ChannelPageProps) {
  const { channelId } = await params;

  return <ChannelView channelId={channelId} />;
}
