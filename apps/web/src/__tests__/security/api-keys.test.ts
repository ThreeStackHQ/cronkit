/**
 * SEC-002: API Key Generation Tests
 *
 * Verifies SHA-256 hashing, plaintext returned once, prefix stored.
 */

import { describe, it, expect } from "vitest";
import { generateApiKey, hashApiKey } from "../../lib/api-keys";

describe("API Key Generation (SEC-002)", () => {
  it("generates a key with ck_ prefix", () => {
    const { keyPlain } = generateApiKey();
    expect(keyPlain.startsWith("ck_")).toBe(true);
  });

  it("returns a prefix of 8 characters", () => {
    const { prefix } = generateApiKey();
    expect(prefix.length).toBe(8);
    expect(prefix.startsWith("ck_")).toBe(true);
  });

  it("returns a SHA-256 hash (64 hex chars)", () => {
    const { keyHash } = generateApiKey();
    expect(keyHash).toMatch(/^[0-9a-f]{64}$/);
  });

  it("hash is deterministic for the same key", () => {
    const { keyPlain, keyHash } = generateApiKey();
    expect(hashApiKey(keyPlain)).toBe(keyHash);
  });

  it("different keys produce different hashes", () => {
    const key1 = generateApiKey();
    const key2 = generateApiKey();
    expect(key1.keyHash).not.toBe(key2.keyHash);
    expect(key1.keyPlain).not.toBe(key2.keyPlain);
  });
});
