import { MoreHorizontalIcon, ShieldIcon, UserIcon, UserMinusIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { UserAvatar } from "@/components/user-avatar";
import type { AssignableRole, WorkspaceMember } from "@/schemas/member";
import { OnlineStatus } from "./online-status";

type MemberItemProps = {
  member: WorkspaceMember;
  isOnline: boolean;
  canManage: boolean;
  onChangeRole: (member: WorkspaceMember, role: AssignableRole) => void;
  onRemove: (member: WorkspaceMember) => void;
};

export function MemberItem({ member, isOnline, canManage, onChangeRole, onRemove }: MemberItemProps) {
  return (
    <li className="flex items-center gap-3 px-4 py-2">
      <UserAvatar user={member}>
        <OnlineStatus isOnline={isOnline} />
      </UserAvatar>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className="truncate text-sm font-medium">{member.name}</p>
          {member.role !== "member" && (
            <Badge variant="secondary" className="capitalize">
              {member.role}
            </Badge>
          )}
        </div>

        <p className="truncate text-xs text-muted-foreground">{member.email}</p>
      </div>

      {canManage && (
        <DropdownMenu>
          <DropdownMenuTrigger
            render={<Button variant="ghost" size="icon" className="size-8" aria-label={`Manage ${member.name}`} />}
          >
            <MoreHorizontalIcon className="size-4" />
          </DropdownMenuTrigger>

          <DropdownMenuContent align="end" className="w-52">
            {member.role === "admin" ? (
              <DropdownMenuItem onClick={() => onChangeRole(member, "member")}>
                <UserIcon />
                Make member
              </DropdownMenuItem>
            ) : (
              <DropdownMenuItem onClick={() => onChangeRole(member, "admin")}>
                <ShieldIcon />
                Make admin
              </DropdownMenuItem>
            )}

            <DropdownMenuSeparator />

            <DropdownMenuItem variant="destructive" onClick={() => onRemove(member)}>
              <UserMinusIcon />
              Remove from workspace
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </li>
  );
}
