/**
 * CRON_SECRET Bearer token verification using timing-safe comparison.
 *
 * SEC-003
 */

import { timingSafeEqual } from "crypto";

/**
 * Verifies that the provided Bearer token matches CRON_SECRET
 * using a constant-time comparison to prevent timing attacks.
 */
export function verifyCronSecret(
  authHeader: string | null,
  cronSecret: string
): boolean {
  if (!authHeader) return false;

  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  if (!match?.[1]) return false;

  const provided = Buffer.from(match[1]);
  const expected = Buffer.from(cronSecret);

  if (provided.length !== expected.length) return false;

  return timingSafeEqual(provided, expected);
}
