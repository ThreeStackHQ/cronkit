/**
 * SEC-007: HTML Escaping Tests
 */

import { describe, it, expect } from "vitest";
import { escapeHtml } from "../../lib/escape-html";
import { buildAlertEmailHtml } from "../../lib/email";

describe("HTML Escaping (SEC-007)", () => {
  it("escapes < and >", () => {
    expect(escapeHtml("<script>alert(1)</script>")).toBe(
      "&lt;script&gt;alert(1)&lt;/script&gt;"
    );
  });

  it("escapes &", () => {
    expect(escapeHtml("a & b")).toBe("a &amp; b");
  });

  it("escapes quotes", () => {
    expect(escapeHtml('"hello\'')).toBe("&quot;hello&#39;");
  });

  it("preserves safe strings", () => {
    expect(escapeHtml("Hello World")).toBe("Hello World");
  });
});

describe("Alert Email XSS Prevention (SEC-007)", () => {
  it("escapes job name in email HTML", () => {
    const html = buildAlertEmailHtml({
      to: "test@example.com",
      jobName: '<img src=x onerror=alert(1)>',
      jobUrl: "https://example.com",
      workspaceName: "My Workspace",
      consecutiveFailures: 3,
      errorMessage: "timeout",
    });

    expect(html).not.toContain("<img");
    expect(html).toContain("&lt;img");
  });

  it("escapes workspace name in email HTML", () => {
    const html = buildAlertEmailHtml({
      to: "test@example.com",
      jobName: "Test Job",
      jobUrl: "https://example.com",
      workspaceName: '"><script>alert(1)</script>',
      consecutiveFailures: 3,
      errorMessage: "error",
    });

    expect(html).not.toContain("<script>");
    expect(html).toContain("&lt;script&gt;");
  });

  it("escapes URL in email HTML", () => {
    const html = buildAlertEmailHtml({
      to: "test@example.com",
      jobName: "Test Job",
      jobUrl: 'javascript:alert("xss")',
      workspaceName: "Workspace",
      consecutiveFailures: 3,
      errorMessage: "error",
    });

    expect(html).toContain("javascript:alert(&quot;xss&quot;)");
  });
});
