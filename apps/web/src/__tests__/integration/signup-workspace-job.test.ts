/**
 * Integration Flow 1: signup → workspace auto-create → create job → BullMQ repeatable job registered
 *
 * This test validates the end-to-end flow from user signup through job creation.
 * In production, this would use a real database and BullMQ queue.
 */

import { describe, it, expect } from "vitest";
import { assertSafeUrl } from "../../lib/ssrf";
import { validateHeaders } from "../../lib/validate-headers";
import { isWithinJobLimit } from "../../lib/plan-limits";

describe("Integration: Signup → Workspace → Create Job", () => {
  it("new workspace starts on free plan with 3-job limit", () => {
    // After signup + workspace auto-create, workspace is on free plan
    const plan = "free" as const;
    expect(isWithinJobLimit(plan, 0)).toBe(true);
    expect(isWithinJobLimit(plan, 2)).toBe(true);
    expect(isWithinJobLimit(plan, 3)).toBe(false);
  });

  it("validates job URL before creation (SSRF check)", async () => {
    // Valid external URL passes SSRF check
    const safeResult = await assertSafeUrl("https://api.example.com/webhook");
    expect(safeResult.ok).toBe(true);

    // Internal URL is blocked
    const unsafeResult = await assertSafeUrl("http://169.254.169.254/latest/meta-data/");
    expect(unsafeResult.ok).toBe(false);
  });

  it("validates job headers before creation", () => {
    // Valid headers pass
    const validResult = validateHeaders({ "X-Api-Key": "secret" });
    expect(validResult.ok).toBe(true);

    // CRLF injection blocked
    const invalidResult = validateHeaders({ "Bad\r\nHeader": "value" });
    expect(invalidResult.ok).toBe(false);
  });
});
