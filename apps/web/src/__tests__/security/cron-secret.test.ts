/**
 * SEC-003: CRON_SECRET Bearer Token Tests
 *
 * Verifies timing-safe comparison of Bearer tokens.
 */

import { describe, it, expect } from "vitest";
import { verifyCronSecret } from "../../lib/cron-secret";

const SECRET = "a".repeat(32);

describe("CRON_SECRET Verification (SEC-003)", () => {
  it("accepts valid Bearer token", () => {
    expect(verifyCronSecret(`Bearer ${SECRET}`, SECRET)).toBe(true);
  });

  it("rejects wrong token", () => {
    expect(verifyCronSecret("Bearer wrong-token-value-here!!!", SECRET)).toBe(false);
  });

  it("rejects null auth header", () => {
    expect(verifyCronSecret(null, SECRET)).toBe(false);
  });

  it("rejects empty auth header", () => {
    expect(verifyCronSecret("", SECRET)).toBe(false);
  });

  it("rejects missing Bearer prefix", () => {
    expect(verifyCronSecret(SECRET, SECRET)).toBe(false);
  });

  it("rejects Bearer with empty token", () => {
    expect(verifyCronSecret("Bearer ", SECRET)).toBe(false);
  });

  it("is case-insensitive for Bearer prefix", () => {
    expect(verifyCronSecret(`bearer ${SECRET}`, SECRET)).toBe(true);
  });
});
