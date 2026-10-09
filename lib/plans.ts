import "server-only";

import { getKindeServerSession } from "@kinde-oss/kinde-auth-nextjs/server";

export const FREE_PLAN_KEY = "free";

/** Fallback limits for users who don't yet have a Kinde billing subscription. */
export const FREE_LIMITS = {
  maxWorkspaces: 2,
  maxChannels: 3,
} as const;

export type PlanLimits = {
  planKey: string;
  /** `null` means unlimited. */
  maxWorkspaces: number | null;
  /** `null` means unlimited. */
  maxChannels: number | null;
};

const FEATURE_KEYS = {
  maxWorkspaces: "max_workspaces",
  maxChannels: "max_channels",
} as const;

async function loadEntitlements() {
  try {
    const { getEntitlements } = getKindeServerSession();
    return await getEntitlements();
  } catch (error) {
    console.error("[plans] failed to load Kinde entitlements", error);
    return null;
  }
}

/** Kinde reports an absent or non-positive limit as "unlimited". */
function normalizeLimit(value: number | null | undefined): number | null {
  if (value === null || value === undefined || value <= 0) {
    return null;
  }

  return value;
}

/**
 * Resolve the caller's plan and limits from Kinde billing entitlements.
 *
 * Limits are configured as metered plan features (`max_workspaces`,
 * `max_channels`). When the session has no plan at all (e.g. a user who hasn't
 * subscribed) we fall back to the Free tier.
 *
 * A subscribed plan that is missing one of these features falls back to the
 * Free allowance for that feature rather than being treated as unlimited, so a
 * misconfigured or cancelled plan can never grant unbounded access.
 */
export async function getPlanLimits(): Promise<PlanLimits> {
  const entitlements = await loadEntitlements();
  const subscribedPlan = entitlements?.plans?.[0];

  if (!subscribedPlan) {
    return {
      planKey: FREE_PLAN_KEY,
      maxWorkspaces: FREE_LIMITS.maxWorkspaces,
      maxChannels: FREE_LIMITS.maxChannels,
    };
  }

  const resolveLimit = (featureKey: string, freeLimit: number): number | null => {
    const entitlement = entitlements?.entitlements?.find((item) => item.featureKey === featureKey);

    if (!entitlement) {
      console.warn(
        `[plans] plan "${subscribedPlan.key}" has no "${featureKey}" feature entitlement; using Free limit (${freeLimit})`
      );
      return freeLimit;
    }

    return normalizeLimit(entitlement.entitlementLimitMax);
  };

  return {
    planKey: subscribedPlan.key ?? FREE_PLAN_KEY,
    maxWorkspaces: resolveLimit(FEATURE_KEYS.maxWorkspaces, FREE_LIMITS.maxWorkspaces),
    maxChannels: resolveLimit(FEATURE_KEYS.maxChannels, FREE_LIMITS.maxChannels),
  };
}
