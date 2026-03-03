import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getDb, cronJobs, executions, eq, and, gte, sql } from "@cronkit/db";
import { requireAuth, isAuthError } from "@/lib/api-auth";

export async function GET(
  _request: NextRequest,
  { params }: { params: { id: string } },
): Promise<NextResponse> {
  const auth = await requireAuth();
  if (isAuthError(auth)) return auth;

  const db = getDb();

  const job = await db.query.cronJobs.findFirst({
    where: and(
      eq(cronJobs.id, params.id),
      eq(cronJobs.workspaceId, auth.workspaceId),
    ),
  });

  if (!job) {
    return NextResponse.json(
      { status: "fail", message: "Job not found", code: "NOT_FOUND" },
      { status: 404 },
    );
  }

  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

  const stats = await db
    .select({
      totalExecutions7d: sql<number>`count(*)::int`,
      successCount: sql<number>`count(*) filter (where ${executions.status} = 'success')::int`,
      failureCount7d: sql<number>`count(*) filter (where ${executions.status} = 'failure')::int`,
      avgDurationMs: sql<number>`coalesce(avg(${executions.durationMs})::int, 0)`,
      p95DurationMs: sql<number>`coalesce(percentile_cont(0.95) within group (order by ${executions.durationMs})::int, 0)`,
    })
    .from(executions)
    .where(
      and(
        eq(executions.cronJobId, params.id),
        gte(executions.triggeredAt, sevenDaysAgo),
      ),
    );

  const result = stats[0];
  const totalExecutions7d = result?.totalExecutions7d ?? 0;
  const successCount = result?.successCount ?? 0;
  const successRate7d = totalExecutions7d > 0
    ? Math.round((successCount / totalExecutions7d) * 10000) / 100
    : 0;

  return NextResponse.json({
    status: "success",
    data: {
      successRate7d,
      avgDurationMs: result?.avgDurationMs ?? 0,
      p95DurationMs: result?.p95DurationMs ?? 0,
      failureCount7d: result?.failureCount7d ?? 0,
      totalExecutions7d,
    },
  });
}
