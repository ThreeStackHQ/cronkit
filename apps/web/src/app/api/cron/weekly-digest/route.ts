import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getDb, workspaces, cronJobs, executions, users, eq, gte, and, count, avg, sql } from "@cronkit/db";
import { Resend } from "resend";

export async function GET(request: NextRequest): Promise<NextResponse> {
  const cronSecret = request.headers.get("authorization")?.replace("Bearer ", "");

  if (!cronSecret || cronSecret !== process.env.CRON_SECRET) {
    return NextResponse.json(
      { status: "fail", message: "Unauthorized", code: "UNAUTHORIZED" },
      { status: 401 },
    );
  }

  const resendKey = process.env.RESEND_API_KEY;
  if (!resendKey) {
    return NextResponse.json(
      { status: "fail", message: "RESEND_API_KEY not configured" },
      { status: 500 },
    );
  }

  const resend = new Resend(resendKey);
  const db = getDb();

  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

  const allWorkspaces = await db.query.workspaces.findMany();

  let emailsSent = 0;

  for (const workspace of allWorkspaces) {
    const user = await db.query.users.findFirst({
      where: eq(users.id, workspace.userId),
    });

    if (!user?.email) continue;

    const jobs = await db.query.cronJobs.findMany({
      where: eq(cronJobs.workspaceId, workspace.id),
    });

    if (jobs.length === 0) continue;

    const jobIds = jobs.map((j) => j.id);

    const stats = await db
      .select({
        totalExecutions: count(),
        successCount: sql<number>`count(*) filter (where ${executions.status} = 'success')::int`,
        avgDurationMs: sql<number>`coalesce(avg(${executions.durationMs})::int, 0)`,
      })
      .from(executions)
      .where(
        and(
          sql`${executions.cronJobId} = ANY(${jobIds})`,
          gte(executions.triggeredAt, sevenDaysAgo),
        ),
      );

    const result = stats[0];
    const totalExecs = result?.totalExecutions ?? 0;
    const successCount = result?.successCount ?? 0;
    const successRate =
      totalExecs > 0
        ? Math.round((successCount / totalExecs) * 100)
        : 0;
    const avgDuration = result?.avgDurationMs ?? 0;

    try {
      await resend.emails.send({
        from: "CronKit <digest@cronkit.io>",
        to: user.email,
        subject: `[CronKit] Weekly Digest — ${workspace.name}`,
        html: `
          <h2>CronKit Weekly Digest</h2>
          <p>Here's your weekly summary for <strong>${workspace.name}</strong>:</p>
          <ul>
            <li><strong>Jobs configured:</strong> ${jobs.length}</li>
            <li><strong>Executions this week:</strong> ${totalExecs}</li>
            <li><strong>Success rate:</strong> ${successRate}%</li>
            <li><strong>Avg response time:</strong> ${avgDuration}ms</li>
          </ul>
          <p><a href="${process.env.NEXTAUTH_URL ?? "https://cronkit.io"}/dashboard">View Dashboard</a></p>
        `,
      });
      emailsSent++;
    } catch (err) {
      console.error(`Failed to send digest to ${user.email}:`, err);
    }
  }

  return NextResponse.json({
    status: "success",
    data: { emailsSent, workspacesProcessed: allWorkspaces.length },
  });
}
