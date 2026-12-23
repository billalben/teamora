"use client";

import { createContext, type ReactNode, useContext, useEffect, useState } from "react";
import { CommandMenu } from "@/features/search/components/command-menu";

const OpenCommandMenuContext = createContext<(() => void) | null>(null);

/** Opens the command menu with Cmd+K or Ctrl+K, from anywhere in a workspace. */
export function CommandMenuProvider({ children }: { children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const [open] = useState(() => () => setIsOpen(true));

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== "k" || !(event.metaKey || event.ctrlKey) || event.shiftKey || event.altKey)
        return;

      event.preventDefault();
      setIsOpen((current) => !current);
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => document.removeEventListener("keydown", handleKeyDown);
  }, []);

  return (
    <OpenCommandMenuContext.Provider value={open}>
      {children}
      <CommandMenu open={isOpen} onOpenChange={setIsOpen} />
    </OpenCommandMenuContext.Provider>
  );
}

export function useOpenCommandMenu() {
  const open = useContext(OpenCommandMenuContext);

  if (!open) throw new Error("useOpenCommandMenu must be used within a CommandMenuProvider");

  return open;
}
