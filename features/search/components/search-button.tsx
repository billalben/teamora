"use client";

import { SearchIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/kbd";
import { useOpenCommandMenu } from "@/features/search/providers/command-menu-provider";
import { useIsHydrated } from "@/hooks/use-is-hydrated";

const isApple = () => /Mac|iPhone|iPad/.test(navigator.userAgent);

export function SearchButton() {
  const openCommandMenu = useOpenCommandMenu();
  const isHydrated = useIsHydrated();

  return (
    <Button
      type="button"
      variant="outline"
      className="w-full justify-start text-muted-foreground"
      aria-keyshortcuts="Meta+K Control+K"
      onClick={openCommandMenu}
    >
      <SearchIcon />
      Search
      {/* The server doesn't know the keyboard. */}
      {isHydrated && (
        <Kbd aria-hidden className="ml-auto pointer-coarse:hidden">
          {isApple() ? "⌘K" : "Ctrl K"}
        </Kbd>
      )}
    </Button>
  );
}
