/**
 * Plan-based job limits enforcement.
 *
 * SEC-006
 *
 * Free  = 3 jobs
 * Indie = 20 jobs
 * Pro   = unlimited
 */

export type PlanTier = "free" | "indie" | "pro";

const PLAN_JOB_LIMITS: Record<PlanTier, number> = {
  free: 3,
  indie: 20,
  pro: Infinity,
};

/** Maps Stripe price IDs to plan tiers. */
const PRICE_ID_TO_PLAN: Record<string, PlanTier> = {
  // These should be configured via env, but kept here as defaults.
  price_indie_monthly: "indie",
  price_indie_yearly: "indie",
  price_pro_monthly: "pro",
  price_pro_yearly: "pro",
};

export function getPlanFromPriceId(priceId: string | null): PlanTier {
  if (!priceId) return "free";
  return PRICE_ID_TO_PLAN[priceId] ?? "free";
}

export function getJobLimit(plan: PlanTier): number {
  return PLAN_JOB_LIMITS[plan];
}

export function isWithinJobLimit(plan: PlanTier, currentJobCount: number): boolean {
  const limit = getJobLimit(plan);
  return currentJobCount < limit;
}

/**
 * Returns the number of jobs that must be deactivated when downgrading.
 * Returns 0 if the workspace is within limits.
 */
export function getExcessJobCount(plan: PlanTier, currentJobCount: number): number {
  const limit = getJobLimit(plan);
  return Math.max(0, currentJobCount - limit);
}
