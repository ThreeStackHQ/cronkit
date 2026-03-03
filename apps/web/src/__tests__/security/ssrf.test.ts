/**
 * SEC-001: SSRF Protection Tests
 *
 * Verifies that private IP ranges, metadata endpoints, and dangerous
 * protocols are blocked before HTTP calls.
 */

import { describe, it, expect } from "vitest";
import { assertSafeUrl } from "../../lib/ssrf";

describe("SSRF Protection (SEC-001)", () => {
  describe("blocks private/reserved IPv4 ranges", () => {
    const blockedIps = [
      "http://127.0.0.1/admin",
      "http://127.0.0.2:8080",
      "http://10.0.0.1",
      "http://10.255.255.255",
      "http://172.16.0.1",
      "http://172.31.255.255",
      "http://192.168.0.1",
      "http://192.168.1.100:3000",
      "http://0.0.0.0",
    ];

    for (const url of blockedIps) {
      it(`blocks ${url}`, async () => {
        const result = await assertSafeUrl(url);
        expect(result.ok).toBe(false);
        expect(result.reason).toContain("Blocked IP");
      });
    }
  });

  describe("blocks cloud metadata endpoints", () => {
    it("blocks AWS metadata (169.254.169.254)", async () => {
      const result = await assertSafeUrl("http://169.254.169.254/latest/meta-data/");
      expect(result.ok).toBe(false);
    });

    it("blocks GCP metadata hostname", async () => {
      const result = await assertSafeUrl("http://metadata.google.internal/computeMetadata/v1/");
      expect(result.ok).toBe(false);
    });
  });

  describe("blocks IPv6 loopback and private ranges", () => {
    it("blocks ::1", async () => {
      const result = await assertSafeUrl("http://[::1]/");
      expect(result.ok).toBe(false);
    });
  });

  describe("blocks non-HTTP protocols", () => {
    const blockedProtocols = [
      "file:///etc/passwd",
      "ftp://internal-server/data",
      "gopher://internal:70/",
    ];

    for (const url of blockedProtocols) {
      it(`blocks ${url}`, async () => {
        const result = await assertSafeUrl(url);
        expect(result.ok).toBe(false);
        expect(result.reason).toContain("Blocked protocol");
      });
    }
  });

  describe("allows safe public URLs", () => {
    it("allows https://example.com", async () => {
      const result = await assertSafeUrl("https://example.com/webhook");
      expect(result.ok).toBe(true);
    });

    it("allows http://example.com", async () => {
      const result = await assertSafeUrl("http://example.com/api/health");
      expect(result.ok).toBe(true);
    });
  });

  describe("blocks invalid inputs", () => {
    it("blocks empty string", async () => {
      const result = await assertSafeUrl("");
      expect(result.ok).toBe(false);
    });

    it("blocks malformed URL", async () => {
      const result = await assertSafeUrl("not-a-url");
      expect(result.ok).toBe(false);
    });
  });
});
