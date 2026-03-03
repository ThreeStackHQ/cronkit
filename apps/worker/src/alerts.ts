import { Resend } from "resend";
import { getDb, cronJobs, executions, eq, desc } from "@cronkit/db";

let _resend: Resend | null = null;

function getResend(): Resend {
  if (!_resend) {
    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
      throw new Error("RESEND_API_KEY environment variable is required");
    }
    _resend = new Resend(apiKey);
  }
  return _resend;
}

export async function sendFailureAlert(cronJobId: string): Promise<void> {
  const db = getDb();

  const job = await db.query.cronJobs.findFirst({
    where: eq(cronJobs.id, cronJobId),
  });

  if (!job || !job.alertEmail) return;
  if (job.consecutiveFailures < 3) return;

  if (job.lastAlertSentAt) {
    const hoursSinceLastAlert =
      (Date.now() - job.lastAlertSentAt.getTime()) / (1000 * 60 * 60);
    if (hoursSinceLastAlert < 24) return;
  }

  const recentFailures = await db.query.executions.findMany({
    where: eq(executions.cronJobId, cronJobId),
    orderBy: desc(executions.createdAt),
    limit: 3,
  });

  const failureReasons = recentFailures
    .map((e, i) => `${i + 1}. ${e.error ?? `HTTP ${e.httpStatus}`}`)
    .join("\n");

  const dashboardUrl = process.env.NEXTAUTH_URL ?? "https://cronkit.io";

  try {
    const resend = getResend();
    await resend.emails.send({
      from: "CronKit Alerts <alerts@cronkit.io>",
      to: job.alertEmail,
      subject: `[CronKit] Job "${job.name}" has failed ${job.consecutiveFailures} times`,
      html: `
        <h2>CronKit Job Failure Alert</h2>
        <p>Your cron job <strong>${job.name}</strong> has failed ${job.consecutiveFailures} consecutive times.</p>
        <p><strong>URL:</strong> ${job.url}</p>
        <h3>Last 3 failure reasons:</h3>
        <pre>${failureReasons}</pre>
        <p><a href="${dashboardUrl}/dashboard">View in Dashboard</a></p>
      `,
    });

    await db
      .update(cronJobs)
      .set({ lastAlertSentAt: new Date() })
      .where(eq(cronJobs.id, cronJobId));

    console.log(`Alert sent to ${job.alertEmail} for job ${job.name}`);
  } catch (err) {
    console.error(`Failed to send alert email for job ${cronJobId}:`, err);
  }
}
