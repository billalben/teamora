"use client";

import { SparklesIcon } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { linkCitations } from "@/features/ai/lib/citations";
import { messagePath } from "@/features/message/lib/message-link";
import { client } from "@/lib/orpc";
import type { CatchUpMetadata } from "@/schemas/ai";
import { SummaryPopover, SummaryText } from "./summary-popover";

/** Summarizes what was said in a channel since the user stopped reading. */
export function CatchUp({ channelId, since }: { channelId: string; since: Date }) {
  const { workspaceId } = useParams<{ workspaceId: string }>();

  return (
    <SummaryPopover<CatchUpMetadata>
      id={`catch-up:${channelId}:${since.getTime()}`}
      title="What you missed"
      generate={(signal) => client.ai.channel.catchUp.generate({ channelId, since }, { signal })}
      trigger={
        <Button type="button" size="xs" variant="outline">
          <SparklesIcon className="text-primary" />
          Catch me up
        </Button>
      }
    >
      {(text, metadata, close) => {
        const hrefs = metadata?.sources.map((source) => messagePath(workspaceId, source)) ?? [];

        return (
          <div className="space-y-2">
            <SummaryText
              components={{
                // Only our own links. Anything else the AI writes stays text.
                a: ({ href, children }) =>
                  href && hrefs.includes(href) ? (
                    <Link
                      href={href}
                      onClick={close}
                      aria-label={`Open message ${String(children)}`}
                      className="mx-0.5 inline-flex h-4 min-w-4 items-center justify-center rounded-sm bg-accent px-1 align-text-top text-[0.65rem] font-medium text-accent-foreground hover:underline"
                    >
                      {children}
                    </Link>
                  ) : (
                    <>{children}</>
                  ),
              }}
            >
              {linkCitations(text, hrefs)}
            </SummaryText>

            {metadata?.isPartial && (
              <p className="text-xs text-muted-foreground">
                There was a lot to read, so this covers the latest {metadata.sources.length} messages.
              </p>
            )}
          </div>
        );
      }}
    </SummaryPopover>
  );
}
