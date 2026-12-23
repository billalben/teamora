"use client";

import { SmilePlusIcon } from "lucide-react";
import { useState } from "react";
import { IconButton } from "@/components/icon-button";
import { EmojiPicker, EmojiPickerContent, EmojiPickerFooter, EmojiPickerSearch } from "@/components/ui/emoji-picker";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

type EmojiReactionProps = {
  onSelectEmoji: (emoji: string) => void;
  onOpenChange?: (open: boolean) => void;
  className?: string;
};

export function EmojiReaction({ onSelectEmoji, onOpenChange, className }: EmojiReactionProps) {
  const [open, setOpen] = useState(false);

  const handleOpenChange = (next: boolean) => {
    setOpen(next);
    onOpenChange?.(next);
  };

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger
        render={
          <IconButton label="Add a reaction" size="icon-sm" className={cn("text-muted-foreground", className)}>
            <SmilePlusIcon />
          </IconButton>
        }
      />

      <PopoverContent className="w-fit p-0" align="start">
        <EmojiPicker
          className="h-80"
          onEmojiSelect={({ emoji }) => {
            onSelectEmoji(emoji);
            handleOpenChange(false);
          }}
        >
          <EmojiPickerSearch autoFocus />
          <EmojiPickerContent />
          <EmojiPickerFooter />
        </EmojiPicker>
      </PopoverContent>
    </Popover>
  );
}
