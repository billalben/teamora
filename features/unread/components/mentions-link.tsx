"use client";

import { AtSignIcon } from "lucide-react";
import Link from "next/link";
import { useParams, usePathname } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { useMentionCount } from "@/features/unread/hooks/use-unread";
import { cn } from "@/lib/utils";

export function MentionsLink() {
  const { workspaceId } = useParams<{ workspaceId: string }>();
  const count = useMentionCount();
  const href = `/workspace/${workspaceId}/mentions`;
  const isActive = usePathname() === href;

  return (
    <Link
      href={href}
      aria-current={isActive ? "page" : undefined}
      className={buttonVariants({
        variant: "ghost",
        className: cn(
          "w-full justify-start px-2 py-1 text-sm text-muted-foreground hover:text-accent-foreground",
          count > 0 && "font-semibold text-foreground",
          isActive && "bg-accent text-accent-foreground"
        ),
      })}
    >
      <AtSignIcon size={16} />
      Mentions
      {count > 0 && (
        <Badge className="ml-auto tabular-nums">
          {count}
          <span className="sr-only">unread</span>
        </Badge>
      )}
    </Link>
  );
}
