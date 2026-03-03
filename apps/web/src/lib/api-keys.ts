/**
 * API key generation and validation using SHA-256.
 * Plaintext is shown once on creation; only the hash is stored.
 *
 * SEC-002
 */

import { randomBytes, createHash } from "crypto";

const KEY_PREFIX = "ck_";
const KEY_BYTE_LENGTH = 32; // 256 bits of entropy

/**
 * Generates a new API key. Returns both the plaintext (show once)
 * and the SHA-256 hash (store in DB).
 */
export function generateApiKey(): { keyPlain: string; keyHash: string; prefix: string } {
  const raw = randomBytes(KEY_BYTE_LENGTH).toString("hex");
  const keyPlain = `${KEY_PREFIX}${raw}`;
  const prefix = keyPlain.slice(0, 8); // "ck_XXXXX" — safe to display
  const keyHash = hashApiKey(keyPlain);

  return { keyPlain, keyHash, prefix };
}

/**
 * Deterministically hashes an API key with SHA-256 for storage/lookup.
 */
export function hashApiKey(keyPlain: string): string {
  return createHash("sha256").update(keyPlain).digest("hex");
}
