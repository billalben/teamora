import { redirect } from "next/navigation";
import { CreateWorkspaceForm } from "@/features/workspace/components/create-workspace-form";
import { client } from "@/lib/orpc";

export default async function WorkspacePage() {
  const [firstWorkspace] = await client.workspace.list();

  if (firstWorkspace) redirect(`/workspace/${firstWorkspace.id}`);

  return (
    <main className="flex h-full items-center justify-center p-6">
      <div className="w-full max-w-sm">
        <h1 className="text-2xl font-semibold">Create your workspace</h1>
        <p className="mt-2 mb-6 text-sm text-muted-foreground">
          A workspace is where your team&apos;s channels and messages live. If a teammate invited you, open their
          invitation link instead.
        </p>

        <CreateWorkspaceForm id="onboarding-workspace" />
      </div>
    </main>
  );
}
