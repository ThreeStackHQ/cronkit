export const PLAN_LIMITS = {
  free: { maxJobs: 3 },
  indie: { maxJobs: 20 },
  pro: { maxJobs: Infinity },
} as const;

export type PlanName = keyof typeof PLAN_LIMITS;

export function getJobLimit(plan: PlanName): number {
  return PLAN_LIMITS[plan].maxJobs;
}
