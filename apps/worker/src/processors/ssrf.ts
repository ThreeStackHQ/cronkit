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

    if (a === 127) return true;       // 127.0.0.0/8  — loopback
    if (a === 10) return true;        // 10.0.0.0/8   — private
    if (a === 172 && b !== undefined && b >= 16 && b <= 31) return true; // 172.16.0.0/12
    if (a === 192 && b === 168) return true;  // 192.168.0.0/16
    if (a === 169 && b === 254) return true;  // 169.254.0.0/16 — link-local + AWS metadata
    if (a === 0) return true;         // 0.0.0.0/8

    return false;
  }

  // IPv6 checks
  if (isIP(ip) === 6) {
    const normalized = ip.toLowerCase();
    if (normalized === "::1") return true;
    if (normalized === "::") return true;
    if (normalized.startsWith("fe80:")) return true;
    if (normalized.startsWith("fc") || normalized.startsWith("fd")) return true;
    if (normalized.startsWith("::ffff:127.")) return true;
    if (normalized.startsWith("::ffff:10.")) return true;
    if (normalized.startsWith("::ffff:192.168.")) return true;
    if (normalized.startsWith("::ffff:172.")) {
      const octet = parseInt(normalized.split("::ffff:172.")[1]?.split(".")[0] ?? "0", 10);
      if (octet >= 16 && octet <= 31) return true;
    }
    if (normalized.startsWith("::ffff:169.254.")) return true;
    return false;
  }

  return true;
}

export interface SsrfCheckResult {
  ok: boolean;
  reason?: string;
}

export async function assertSafeUrl(rawUrl: string): Promise<SsrfCheckResult> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return { ok: false, reason: "Invalid URL" };
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return { ok: false, reason: `Blocked protocol: ${parsed.protocol}` };
  }

  const hostname = parsed.hostname;

  if (BLOCKED_HOSTNAMES.has(hostname.toLowerCase())) {
    return { ok: false, reason: `Blocked hostname: ${hostname}` };
  }

  if (isIP(hostname)) {
    if (isBlockedIp(hostname)) {
      return { ok: false, reason: `Blocked IP: ${hostname}` };
    }
    return { ok: true };
  }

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
