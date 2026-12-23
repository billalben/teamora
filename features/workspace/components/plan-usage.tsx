"use client";

import { orpc } from "@/lib/orpc";
import { useQuery } from "@tanstack/react-query";

function formatLimit(limit: number | null) {
  return limit === null ? "∞" : String(limit);
}

export function PlanUsage() {
  const { data: plan } = useQuery(orpc.plan.get.queryOptions());

  if (!plan) {
    return null;
  }

  return (
    <div className="border-b border-border px-4 py-2 text-xs text-muted-foreground">
      <div className="flex items-center justify-between">
        <span className="font-medium capitalize text-foreground">{plan.planKey} plan</span>
      </div>
      <div className="mt-0.5 flex items-center justify-between">
        <span>Workspaces</span>
        <span>
          {plan.usage.workspaces}/{formatLimit(plan.limits.maxWorkspaces)}
        </span>
      </div>
      <div className="flex items-center justify-between">
        <span>Channels</span>
        <span>
          {plan.usage.channels}/{formatLimit(plan.limits.maxChannels)}
        </span>
      </div>
    </div>
  );
}
