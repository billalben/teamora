import { MentionsInbox } from "@/features/unread/components/mentions-inbox";
import { orpc } from "@/lib/orpc";
import { getQueryClient, HydrateClient } from "@/lib/query/hydration";

type MentionsPageProps = {
  params: Promise<{ workspaceId: string }>;
};

export default async function MentionsPage({ params }: MentionsPageProps) {
  const { workspaceId } = await params;
  const queryClient = getQueryClient();

  await queryClient.prefetchQuery(orpc.mention.list.queryOptions({ input: { workspaceId } }));

  return (
    <HydrateClient client={queryClient}>
      <MentionsInbox />
    </HydrateClient>
  );
}
