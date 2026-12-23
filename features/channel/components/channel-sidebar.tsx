import { ChevronDownIcon, ChevronUpIcon } from "lucide-react";

import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { WorkspaceList } from "@/features/workspace/components/workspace-list";
import { UserNav } from "@/features/workspace/components/user-nav";
import { CreateWorkspace } from "@/features/workspace/components/create-workspace";

import { ChannelList } from "./channel-list";
import { CreateNewChannel } from "./create-new-channel";
import { SearchButton } from "@/features/search/components/search-button";
import { MentionsLink } from "@/features/unread/components/mentions-link";
import { WorkspaceHeader } from "@/features/workspace/components/workspace-header";
import { WorkspaceMembersList } from "@/features/workspace/components/workspace-members-list";

export function ChannelSidebar() {
  return (
    <div className="flex h-full w-full flex-col border-r border-border bg-secondary">
      {/* Mobile-only workspace switcher + user menu (the rail is hidden below md) */}
      <div className="flex items-center gap-2 border-b border-border px-3 py-3 pr-10 md:hidden">
        <div className="min-w-0 flex-1 overflow-x-auto">
          <WorkspaceList orientation="horizontal" />
        </div>

        <CreateWorkspace idPrefix="sidebar" />

        <UserNav idPrefix="sidebar" />
      </div>

      {/* Header */}
      <div className="flex h-14 items-center border-b border-border px-4">
        <WorkspaceHeader />
      </div>

      <div className="space-y-2 px-4 py-2">
        <SearchButton />
        <CreateNewChannel />
      </div>

      {/* Channel List */}
      <div className="flex-1 overflow-y-auto px-4">
        <div className="pb-2">
          <MentionsLink />
        </div>

        <Collapsible defaultOpen>
          <CollapsibleTrigger className="flex w-full items-center justify-between px-2 py-1 text-sm font-medium text-muted-foreground hover:text-accent-foreground [&[data-state=open]>svg]:rotate-180">
            Main
            <ChevronDownIcon size={16} className="transition-transform duration-200" />
          </CollapsibleTrigger>

          <CollapsibleContent>
            <ChannelList />
          </CollapsibleContent>
        </Collapsible>
      </div>

      {/* Members list */}
      <div className="border-t border-border px-4 py-2">
        <Collapsible defaultOpen>
          <CollapsibleTrigger className="flex w-full items-center justify-between px-2 py-1 text-sm font-medium text-muted-foreground hover:text-accent-foreground [&[data-state=open]>svg]:rotate-180">
            Members
            <ChevronUpIcon size={16} className="transition-transform duration-200" />
          </CollapsibleTrigger>

          <CollapsibleContent>
            <WorkspaceMembersList />
          </CollapsibleContent>
        </Collapsible>
      </div>
    </div>
  );
}
