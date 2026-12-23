import type { Metadata } from "next";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { QueryDevtools } from "@/components/query-devtools";
import { GuestBanner } from "@/features/auth/components/guest-banner";
import { CurrentUserProvider } from "@/features/auth/providers/current-user-provider";
import { CreateWorkspace } from "@/features/workspace/components/create-workspace";
import { UserNav } from "@/features/workspace/components/user-nav";
import { WorkspaceList } from "@/features/workspace/components/workspace-list";
import { orpc } from "@/lib/orpc";
import { getQueryClient, HydrateClient } from "@/lib/query/hydration";
import { getCurrentUser } from "@/server/session";

export const metadata: Metadata = { title: { absolute: "Teamora" } };

export default async function WorkspaceLayout({ children }: { children: ReactNode }) {
  const user = await getCurrentUser();

  // The proxy only checks that a cookie exists. This is the real check.
  if (!user) redirect("/sign-in?redirect=/workspace");

  const queryClient = getQueryClient();
  await queryClient.prefetchQuery(orpc.workspace.list.queryOptions());

  return (
    <CurrentUserProvider user={user}>
      <HydrateClient client={queryClient}>
        <div className="flex h-dvh w-full flex-col overflow-hidden">
          {user.isGuest && <GuestBanner />}

          <div className="flex min-h-0 w-full flex-1">
            <div className="hidden h-full w-16 flex-col items-center gap-3 border-r border-border bg-secondary px-2 py-3 md:flex">
              <WorkspaceList />

              <div className="flex-1">
                <CreateWorkspace idPrefix="rail" />
              </div>

              <UserNav idPrefix="rail" />
            </div>

            <div className="min-h-0 min-w-0 flex-1 overflow-hidden">{children}</div>

            <QueryDevtools />
          </div>
        </div>
      </HydrateClient>
    </CurrentUserProvider>
  );
}
