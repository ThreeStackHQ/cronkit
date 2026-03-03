/**
 * Integration Flow 4: Stripe upgrade to Indie → jobsLimit increases from 3 to 20
 *                     → extra jobs can be created
 *
 * Also tests downgrade enforcement (SEC-006).
 */

import { describe, it, expect } from "vitest";
import {
  getPlanFromPriceId,
  getJobLimit,
  isWithinJobLimit,
  getExcessJobCount,
} from "../../lib/plan-limits";

describe("Integration: Stripe Upgrade/Downgrade → Plan Limits", () => {
  it("upgrade from free to indie increases job limit from 3 to 20", () => {
    const freePlan = getPlanFromPriceId(null);
    expect(getJobLimit(freePlan)).toBe(3);

    const indiePlan = getPlanFromPriceId("price_indie_monthly");
    expect(getJobLimit(indiePlan)).toBe(20);

    // User with 3 jobs on free plan is at limit
    expect(isWithinJobLimit(freePlan, 3)).toBe(false);

    // After upgrade to indie, same user can create more
    expect(isWithinJobLimit(indiePlan, 3)).toBe(true);
    expect(isWithinJobLimit(indiePlan, 19)).toBe(true);
  });

  it("upgrade from indie to pro allows unlimited jobs", () => {
    const proPlan = getPlanFromPriceId("price_pro_monthly");
    expect(getJobLimit(proPlan)).toBe(Infinity);
    expect(isWithinJobLimit(proPlan, 1000)).toBe(true);
  });

  it("downgrade from indie to free flags excess jobs", () => {
    // User on indie with 10 jobs downgrades to free
    const excess = getExcessJobCount("free", 10);
    expect(excess).toBe(7); // 10 - 3 = 7 excess jobs to pause
  });

  it("downgrade from pro to indie flags excess jobs", () => {
    const excess = getExcessJobCount("indie", 25);
    expect(excess).toBe(5); // 25 - 20 = 5 excess
  });

  it("no excess when within new plan limits", () => {
    expect(getExcessJobCount("free", 2)).toBe(0);
    expect(getExcessJobCount("indie", 20)).toBe(0);
    expect(getExcessJobCount("pro", 1000)).toBe(0);
  });
});
