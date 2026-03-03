/**
 * SEC-006: Plan Limits Tests
 */

import { describe, it, expect } from "vitest";
import {
  getJobLimit,
  isWithinJobLimit,
  getExcessJobCount,
  getPlanFromPriceId,
} from "../../lib/plan-limits";

describe("Plan Limits (SEC-006)", () => {
  it("free plan allows 3 jobs", () => {
    expect(getJobLimit("free")).toBe(3);
  });

  it("indie plan allows 20 jobs", () => {
    expect(getJobLimit("indie")).toBe(20);
  });

  it("pro plan allows unlimited jobs", () => {
    expect(getJobLimit("pro")).toBe(Infinity);
  });

  it("isWithinJobLimit enforces free plan at 3", () => {
    expect(isWithinJobLimit("free", 2)).toBe(true);
    expect(isWithinJobLimit("free", 3)).toBe(false);
    expect(isWithinJobLimit("free", 4)).toBe(false);
  });

  it("isWithinJobLimit enforces indie plan at 20", () => {
    expect(isWithinJobLimit("indie", 19)).toBe(true);
    expect(isWithinJobLimit("indie", 20)).toBe(false);
  });

  it("pro plan is always within limit", () => {
    expect(isWithinJobLimit("pro", 10_000)).toBe(true);
  });

  it("getExcessJobCount returns excess for downgrade", () => {
    expect(getExcessJobCount("free", 5)).toBe(2);
    expect(getExcessJobCount("free", 3)).toBe(0);
    expect(getExcessJobCount("indie", 25)).toBe(5);
    expect(getExcessJobCount("indie", 15)).toBe(0);
  });

  it("maps unknown price ID to free plan", () => {
    expect(getPlanFromPriceId("unknown")).toBe("free");
    expect(getPlanFromPriceId(null)).toBe("free");
  });

  it("maps known price IDs to correct plans", () => {
    expect(getPlanFromPriceId("price_indie_monthly")).toBe("indie");
    expect(getPlanFromPriceId("price_pro_monthly")).toBe("pro");
  });
});
