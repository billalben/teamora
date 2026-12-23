import { formatDistanceToNow } from "date-fns";
import { UserAvatar } from "@/components/user-avatar";
import type { WorkspaceActivity } from "@/schemas/member";

function ActivityText({ type, actor, target }: WorkspaceActivity) {
  const name = <span className="font-medium text-foreground">{target.name}</span>;

  switch (type) {
    case "MEMBER_JOINED":
      return <>{name} joined the workspace</>;

    case "MEMBER_LEFT":
      return <>{name} left the workspace</>;

    case "MEMBER_REMOVED":
      return (
        <>
          <span className="font-medium text-foreground">{actor?.name ?? "Someone"}</span> removed {name}
        </>
      );
  }
}

export function MemberActivityFeed({ activities }: { activities: WorkspaceActivity[] }) {
  if (activities.length === 0) {
    return <p className="px-4 pb-3 text-xs text-muted-foreground">No activity yet.</p>;
  }

  return (
    <ul className="max-h-40 overflow-y-auto pb-1">
      {activities.map((activity) => (
        <li key={activity.id} className="flex items-start gap-2.5 px-4 py-1.5">
          <UserAvatar className="mt-0.5 size-6" user={activity.target} />

          <div className="min-w-0 flex-1">
            <p className="text-xs leading-snug text-muted-foreground">
              <ActivityText {...activity} />
            </p>
            <p className="text-[11px] text-muted-foreground">
              {formatDistanceToNow(activity.createdAt, { addSuffix: true })}
            </p>
          </div>
        </li>
      ))}
    </ul>
  );
}
