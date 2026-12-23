"use client";

import { Button } from "@/components/ui/button";
import { UserAvatar } from "@/components/user-avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { signOut } from "@/features/auth/lib/sign-out";
import { useCurrentUser } from "@/features/auth/providers/current-user-provider";
import Link from "next/link";
import { Check, LogOutIcon, Moon, Sun, UserIcon } from "lucide-react";
import { useTheme } from "next-themes";

import { cn } from "@/lib/utils";

const themes = ["light", "dark", "system"] as const;

export function UserNav({ idPrefix = "user-nav" }: { idPrefix?: string }) {
  const user = useCurrentUser();
  const { theme, setTheme } = useTheme();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        id={`${idPrefix}-trigger`}
        render={
          <Button
            variant="outline"
            size="icon"
            aria-label="Account menu"
            className="size-12 rounded-xl hover:rounded-lg transition-all duration-200 bg-background/50 border-border/50 hover:bg-accent hover:text-accent-foreground"
          >
            <UserAvatar user={user} />
          </Button>
        }
      />

      <DropdownMenuContent align="end" side="right" sideOffset={8} className="w-52">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="flex items-center gap-3">
            <UserAvatar user={user} />
            <div className="grid flex-1 text-left text-sm leading-tight">
              <p className="truncate font-medium">{user.name}</p>
              <p className="text-xs truncate text-muted-foreground">
                {user.isGuest ? "Temporary demo account" : user.email}
              </p>
            </div>
          </DropdownMenuLabel>

          <DropdownMenuSeparator />

          <DropdownMenuItem render={<Link href="/account" />}>
            <UserIcon />
            Account
          </DropdownMenuItem>

          <DropdownMenuSeparator />

          <DropdownMenuSub>
            <DropdownMenuSubTrigger>
              <Sun className="size-4 dark:hidden" />
              <Moon className="hidden size-4 dark:block" />
              Theme
            </DropdownMenuSubTrigger>

            <DropdownMenuSubContent>
              {themes.map((value) => (
                <DropdownMenuItem key={value} closeOnClick onClick={() => setTheme(value)}>
                  <Check className={cn("size-4", theme === value ? "opacity-100" : "opacity-0")} />
                  <span className="capitalize">{value}</span>
                </DropdownMenuItem>
              ))}
            </DropdownMenuSubContent>
          </DropdownMenuSub>

          <DropdownMenuSeparator />

          <DropdownMenuItem onClick={() => signOut()}>
            <LogOutIcon />
            Sign out
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
