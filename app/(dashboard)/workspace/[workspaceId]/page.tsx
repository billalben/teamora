import { HashIcon } from "lucide-react";
import { redirect } from "next/navigation";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { ChannelsTrigger } from "@/features/channel/components/channels-trigger";
import { CreateNewChannel } from "@/features/channel/components/create-new-channel";
import { orpc } from "@/lib/orpc";
import { getQueryClient } from "@/lib/query/hydration";
import { isWorkspaceAdmin } from "@/schemas/member";

type WorkspacePageProps = {
  params: Promise<{ workspaceId: string }>;
};

export default async function WorkspacePage({ params }: WorkspacePageProps) {
  const { workspaceId } = await params;
  const queryClient = getQueryClient();

  const workspaces = await queryClient.fetchQuery(orpc.workspace.list.queryOptions());
  const workspace = workspaces.find(({ id }) => id === workspaceId);

  if (!workspace) redirect("/workspace");

  const [firstChannel] = await queryClient.fetchQuery(orpc.channel.list.queryOptions({ input: { workspaceId } }));

  if (firstChannel) redirect(`/workspace/${workspaceId}/channel/${firstChannel.id}`);

  const isAdmin = isWorkspaceAdmin(workspace.role);

  return (
    <main className="relative flex h-full w-full items-center justify-center p-6">
      <div className="absolute top-3 left-3">
        <ChannelsTrigger />
      </div>

      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <HashIcon />
          </EmptyMedia>
          <EmptyTitle>No channels yet</EmptyTitle>
          <EmptyDescription>
            {isAdmin
              ? "Create a channel to start the conversation."
              : "Ask a workspace admin to add you to a channel. It will appear in the sidebar."}
          </EmptyDescription>
        </EmptyHeader>
        {isAdmin && (
          <EmptyContent className="mx-auto max-w-xs">
            <CreateNewChannel idPrefix="empty" />
          </EmptyContent>
        )}
      </Empty>
    </main>
  );
}
