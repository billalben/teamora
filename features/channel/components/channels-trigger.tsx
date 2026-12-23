"use client";

import { PanelLeftIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useChatLayout } from "@/features/workspace/providers/chat-layout-provider";

export function ChannelsTrigger({ className }: { className?: string }) {
  const { toggleChannelSidebar } = useChatLayout();

  return (
    <Button
      variant="ghost"
      size="icon"
      className={className}
      onClick={toggleChannelSidebar}
      aria-label="Toggle channels"
    >
      <PanelLeftIcon className="size-4" />
    </Button>
  );
}
