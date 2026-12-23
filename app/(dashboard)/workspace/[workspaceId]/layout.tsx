import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { ChannelSidebar } from "@/features/channel/components/channel-sidebar";
import { CommandMenuProvider } from "@/features/search/providers/command-menu-provider";
import { ChatLayoutProvider } from "@/features/workspace/providers/chat-layout-provider";
import { WorkspaceRealtimeProvider } from "@/features/workspace/providers/workspace-realtime-provider";
import { UnreadTitle } from "@/features/unread/components/unread-title";
import { CHAT_LAYOUT_COOKIE, parseChatLayoutState } from "@/lib/chat-layout";
import { orpc } from "@/lib/orpc";
import { getQueryClient, HydrateClient } from "@/lib/query/hydration";

type WorkspaceLayoutProps = {
  children: ReactNode;
  params: Promise<{ workspaceId: string }>;
};

export default async function WorkspaceLayout({ children, params }: WorkspaceLayoutProps) {
  const { workspaceId } = await params;
  const queryClient = getQueryClient();

  const [workspaces, cookieStore] = await Promise.all([
    queryClient.fetchQuery(orpc.workspace.list.queryOptions()),
    cookies(),
    queryClient.prefetchQuery(orpc.channel.list.queryOptions({ input: { workspaceId } })),
    queryClient.prefetchQuery(orpc.channel.unread.list.queryOptions({ input: { workspaceId } })),
    queryClient.prefetchQuery(orpc.workspace.member.list.queryOptions({ input: { workspaceId } })),
  ]);

  if (!workspaces.some((workspace) => workspace.id === workspaceId)) redirect("/workspace");

  const storedChatLayout = cookieStore.get(CHAT_LAYOUT_COOKIE)?.value;

  return (
    <HydrateClient client={queryClient}>
      <UnreadTitle />
      <WorkspaceRealtimeProvider workspaceId={workspaceId}>
        <CommandMenuProvider>
          <ChatLayoutProvider
            sidebar={<ChannelSidebar />}
            initialState={parseChatLayoutState(storedChatLayout)}
            hasStoredState={storedChatLayout !== undefined}
          >
            {children}
          </ChatLayoutProvider>
        </CommandMenuProvider>
      </WorkspaceRealtimeProvider>
    </HydrateClient>
  );
}
