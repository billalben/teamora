"use client";

import { PortalLink } from "@kinde-oss/kinde-auth-nextjs/components";
import { SparklesIcon } from "lucide-react";

import { Button, buttonVariants } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export type UpgradeFeature = "workspaces" | "channels";

const COPY: Record<UpgradeFeature, { title: string; unit: string; describe: (limit: number | null) => string }> = {
  workspaces: {
    title: "Workspace limit reached",
    unit: "workspaces",
    describe: (limit) =>
      limit === null
        ? "Your current plan has reached its workspace limit."
        : `Your current plan allows up to ${limit} workspaces.`,
  },
  channels: {
    title: "Channel limit reached",
    unit: "channels",
    describe: (limit) =>
      limit === null
        ? "Your current plan has reached its channel limit."
        : `Your current plan allows up to ${limit} channels in this workspace.`,
  },
};

export function UpgradeDialog({
  open,
  onOpenChange,
  feature,
  limit,
  usage,
  planKey,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  feature: UpgradeFeature;
  limit: number | null;
  /** Current consumption of the feature, when known. */
  usage?: number | null;
  /** Kinde plan key, e.g. "free". */
  planKey?: string;
}) {
  const copy = COPY[feature];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{copy.title}</DialogTitle>
          <DialogDescription>{copy.describe(limit)} Upgrade your plan to add more.</DialogDescription>
        </DialogHeader>

        {limit !== null && (
          <div className="rounded-lg border border-border bg-muted/50 px-3 py-2 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Using{planKey ? ` on the ${planKey} plan` : ""}</span>
              <span className="font-medium text-foreground">
                {usage ?? limit} / {limit} {copy.unit}
              </span>
            </div>
          </div>
        )}

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Not now
          </Button>
          <PortalLink className={buttonVariants()} onClick={() => onOpenChange(false)}>
            <SparklesIcon className="size-4" />
            Upgrade plan
          </PortalLink>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
