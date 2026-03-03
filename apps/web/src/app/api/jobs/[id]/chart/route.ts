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

  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const dailyStats = await db
    .select({
      date: sql<string>`date_trunc('day', ${executions.triggeredAt})::date::text`.as("date"),
      successCount: sql<number>`count(*) filter (where ${executions.status} = 'success')::int`,
      failureCount: sql<number>`count(*) filter (where ${executions.status} = 'failure')::int`,
    })
    .from(executions)
    .where(
      and(
        eq(executions.cronJobId, params.id),
        gte(executions.triggeredAt, thirtyDaysAgo),
      ),
    )
    .groupBy(sql`date_trunc('day', ${executions.triggeredAt})::date`)
    .orderBy(sql`date_trunc('day', ${executions.triggeredAt})::date`);

  return NextResponse.json({ status: "success", data: dailyStats });
}
