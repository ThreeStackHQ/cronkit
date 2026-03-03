/**
 * Alert email sender using Resend.
 *
 * SEC-007: Uses escapeHtml() on all user-supplied content to prevent XSS.
 */

import { escapeHtml } from "./escape-html";

export interface AlertEmailParams {
  to: string;
  jobName: string;
  jobUrl: string;
  workspaceName: string;
  consecutiveFailures: number;
  errorMessage: string;
}

/**
 * Builds the HTML body for an alert email.
 * All user-supplied values are HTML-escaped to prevent XSS.
 */
export function buildAlertEmailHtml(params: AlertEmailParams): string {
  const jobName = escapeHtml(params.jobName);
  const jobUrl = escapeHtml(params.jobUrl);
  const workspaceName = escapeHtml(params.workspaceName);
  const errorMessage = escapeHtml(params.errorMessage);

  return `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"></head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; padding: 20px;">
  <h2 style="color: #dc2626;">CronKit Alert: Job Failed</h2>
  <p>Your cron job <strong>${jobName}</strong> in workspace <strong>${workspaceName}</strong> has failed
     ${params.consecutiveFailures} consecutive time(s).</p>
  <table style="border-collapse: collapse; margin: 16px 0;">
    <tr>
      <td style="padding: 4px 12px 4px 0; color: #6b7280;">URL:</td>
      <td style="padding: 4px 0;">${jobUrl}</td>
    </tr>
    <tr>
      <td style="padding: 4px 12px 4px 0; color: #6b7280;">Error:</td>
      <td style="padding: 4px 0;">${errorMessage}</td>
    </tr>
  </table>
  <p style="color: #6b7280; font-size: 12px;">
    This alert was sent because your job failed 3 consecutive times.
    The failure counter will reset on the next successful execution.
  </p>
</body>
</html>`.trim();
}

/**
 * Sends an alert email. Requires RESEND_API_KEY in environment.
 * In this scaffold, we log the email and return success.
 * Production: replace with actual Resend API call.
 */
export async function sendAlertEmail(params: AlertEmailParams): Promise<void> {
  const html = buildAlertEmailHtml(params);

  // In production, use Resend SDK:
  // const resend = new Resend(env.RESEND_API_KEY);
  // await resend.emails.send({ from, to, subject, html });

  console.log(`[EMAIL] Alert sent to ${params.to} for job "${params.jobName}"`);
  console.log(`[EMAIL] HTML length: ${html.length}`);
}
