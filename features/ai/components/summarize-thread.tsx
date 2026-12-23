"use client";

import { SparklesIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { client } from "@/lib/orpc";
import { SummaryPopover, SummaryText } from "./summary-popover";

export function SummarizeThread({ messageId }: { messageId: string }) {
  return (
    <SummaryPopover
      id={`thread-summary:${messageId}`}
      title="Thread summary"
      generate={(signal) => client.ai.thread.summary.generate({ messageId }, { signal })}
      trigger={
        <Button type="button" size="sm" variant="ghost">
          <SparklesIcon className="text-primary" />
          Summarize
        </Button>
      }
    >
      {(text) => <SummaryText>{text}</SummaryText>}
    </SummaryPopover>
  );
}
