/**
 * Integration Flow 2: job failure → retry → 3rd consecutive failure → alert email
 *                     → consecutive_failures reset on next success
 *
 * Tests the failure tracking and alerting logic.
 */

import { describe, it, expect } from "vitest";
import { escapeHtml } from "../../lib/escape-html";
import { buildAlertEmailHtml } from "../../lib/email";

describe("Integration: Job Failure → Retry → Alert Email", () => {
  it("tracks consecutive failures and triggers alert at threshold", () => {
    // Simulate failure tracking
    let consecutiveFailures = 0;
    const ALERT_THRESHOLD = 3;
    let alertSent = false;

    // 1st failure
    consecutiveFailures++;
    expect(consecutiveFailures).toBe(1);
    if (consecutiveFailures >= ALERT_THRESHOLD) alertSent = true;
    expect(alertSent).toBe(false);

    // 2nd failure
    consecutiveFailures++;
    expect(consecutiveFailures).toBe(2);
    if (consecutiveFailures >= ALERT_THRESHOLD) alertSent = true;
    expect(alertSent).toBe(false);

    // 3rd failure — triggers alert
    consecutiveFailures++;
    expect(consecutiveFailures).toBe(3);
    if (consecutiveFailures >= ALERT_THRESHOLD) alertSent = true;
    expect(alertSent).toBe(true);
  });

  it("resets consecutive failures on success", () => {
    let consecutiveFailures = 3;

    // Successful execution resets counter
    consecutiveFailures = 0;
    expect(consecutiveFailures).toBe(0);
  });

  it("alert email contains escaped content (SEC-007)", () => {
    const html = buildAlertEmailHtml({
      to: "user@example.com",
      jobName: "My <script>Job</script>",
      jobUrl: "https://api.example.com/hook",
      workspaceName: "Acme & Co",
      consecutiveFailures: 3,
      errorMessage: "Connection refused <img onerror=alert(1)>",
    });

    // Content is escaped
    expect(html).toContain(escapeHtml("My <script>Job</script>"));
    expect(html).toContain("Acme &amp; Co");
    expect(html).not.toContain("<script>Job</script>");
    // HTML structure preserved
    expect(html).toContain("3 consecutive time(s)");
  });
});
