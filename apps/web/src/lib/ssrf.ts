/**
 * SSRF protection — blocks private IP ranges, loopback, link-local,
 * and cloud metadata endpoints before HTTP calls.
 *
 * SEC-001
 */

import { URL } from "url";
import { isIP } from "net";
import dns from "dns/promises";

const BLOCKED_HOSTNAMES = new Set([
  "metadata.google.internal",
  "metadata.goog",
  "kubernetes.default.svc",
]);

/**
 * Returns true when the IP (v4 or v6) is in a private/reserved range
 * that must never be reached by user-scheduled HTTP jobs.
 */
function isBlockedIp(ip: string): boolean {
  // IPv4 checks
  if (isIP(ip) === 4) {
    const parts = ip.split(".").map(Number);
    const [a, b] = parts;

    // 127.0.0.0/8  — loopback
    if (a === 127) return true;
    // 10.0.0.0/8   — private
    if (a === 10) return true;
    // 172.16.0.0/12 — private
    if (a === 172 && b !== undefined && b >= 16 && b <= 31) return true;
    // 192.168.0.0/16 — private
    if (a === 192 && b === 168) return true;
    // 169.254.0.0/16 — link-local + AWS/Azure metadata
    if (a === 169 && b === 254) return true;
    // 0.0.0.0/8
    if (a === 0) return true;

    return false;
  }

  // IPv6 checks
  if (isIP(ip) === 6) {
    const normalized = ip.toLowerCase();
    // ::1 — loopback
    if (normalized === "::1") return true;
    // :: — unspecified
    if (normalized === "::") return true;
    // fe80::/10 — link-local
    if (normalized.startsWith("fe80:")) return true;
    // fc00::/7 — unique local
    if (normalized.startsWith("fc") || normalized.startsWith("fd")) return true;
    // ::ffff:127. — IPv4-mapped loopback
    if (normalized.startsWith("::ffff:127.")) return true;
    // ::ffff:10. — IPv4-mapped private
    if (normalized.startsWith("::ffff:10.")) return true;
    // ::ffff:192.168. — IPv4-mapped private
    if (normalized.startsWith("::ffff:192.168.")) return true;
    // ::ffff:172.16-31. — IPv4-mapped private
    if (normalized.startsWith("::ffff:172.")) {
      const octet = parseInt(normalized.split("::ffff:172.")[1]?.split(".")[0] ?? "0", 10);
      if (octet >= 16 && octet <= 31) return true;
    }
    // ::ffff:169.254. — IPv4-mapped link-local
    if (normalized.startsWith("::ffff:169.254.")) return true;

    return false;
  }

  // Not a valid IP — block to be safe
  return true;
}

export interface SsrfCheckResult {
  ok: boolean;
  reason?: string;
}

/**
 * Validates a URL against SSRF attacks. Resolves DNS and checks
 * that the target IP is not in a blocked range.
 */
export async function assertSafeUrl(rawUrl: string): Promise<SsrfCheckResult> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return { ok: false, reason: "Invalid URL" };
  }

  // Only allow http and https schemes
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return { ok: false, reason: `Blocked protocol: ${parsed.protocol}` };
  }

  const hostname = parsed.hostname;

  // Block well-known metadata hostnames
  if (BLOCKED_HOSTNAMES.has(hostname.toLowerCase())) {
    return { ok: false, reason: `Blocked hostname: ${hostname}` };
  }

  // If hostname is already an IP literal, check directly
  if (isIP(hostname)) {
    if (isBlockedIp(hostname)) {
      return { ok: false, reason: `Blocked IP: ${hostname}` };
    }
    return { ok: true };
  }

  // Resolve DNS and check all addresses
  try {
    const addresses = await dns.resolve4(hostname).catch(() => [] as string[]);
    const addresses6 = await dns.resolve6(hostname).catch(() => [] as string[]);
    const allAddresses = [...addresses, ...addresses6];

    if (allAddresses.length === 0) {
      return { ok: false, reason: `Could not resolve hostname: ${hostname}` };
    }

    for (const addr of allAddresses) {
      if (isBlockedIp(addr)) {
        return { ok: false, reason: `Hostname ${hostname} resolves to blocked IP: ${addr}` };
      }
    }
  } catch {
    return { ok: false, reason: `DNS resolution failed for ${hostname}` };
  }

  return { ok: true };
}

export { isBlockedIp };
