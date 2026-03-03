/**
 * SEC-004: Rate Limiting Tests
 */

import { describe, it, expect } from "vitest";
import { checkRateLimit } from "../../lib/rate-limit";

describe("Rate Limiting (SEC-004)", () => {
  it("allows requests within limit", () => {
    const key = `test-${Date.now()}-allow`;
    const result = checkRateLimit(key, { maxRequests: 5 });
    expect(result.allowed).toBe(true);
    expect(result.remaining).toBe(4);
  });

  it("blocks requests beyond limit", () => {
    const key = `test-${Date.now()}-block`;
    for (let i = 0; i < 3; i++) {
      checkRateLimit(key, { maxRequests: 3 });
    }
    const result = checkRateLimit(key, { maxRequests: 3 });
    expect(result.allowed).toBe(false);
    expect(result.remaining).toBe(0);
  });

  it("includes retryAfterMs when blocked", () => {
    const key = `test-${Date.now()}-retry`;
    for (let i = 0; i < 2; i++) {
      checkRateLimit(key, { maxRequests: 2, windowMs: 60_000 });
    }
    const result = checkRateLimit(key, { maxRequests: 2, windowMs: 60_000 });
    expect(result.allowed).toBe(false);
    expect(result.retryAfterMs).toBeGreaterThan(0);
  });
});
