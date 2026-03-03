import { NextResponse } from "next/server";
import { getDb, workspaces, cronJobs, executions, subscriptions, eq, and, gte, count } from "@cronkit/db";
import { requireAuth, isAuthError } from "@/lib/api-auth";
import { getJobLimit } from "@/lib/plan-limits";

export async function GET(): Promise<NextResponse> {
  const auth = await requireAuth();
  if (isAuthError(auth)) return auth;

  const db = getDb();

  const workspace = await db.query.workspaces.findFirst({
    where: eq(workspaces.id, auth.workspaceId),
  });

  if (!workspace) {
    return NextResponse.json(
      { status: "fail", message: "Workspace not found", code: "NOT_FOUND" },
      { status: 404 },
    );
  }

  const [jobCount] = await db
    .select({ value: count() })
    .from(cronJobs)
    .where(eq(cronJobs.workspaceId, auth.workspaceId));

  const startOfMonth = new Date();
  startOfMonth.setDate(1);
  startOfMonth.setHours(0, 0, 0, 0);

  const [execCount] = await db
    .select({ value: count() })
    .from(executions)
    .innerJoin(cronJobs, eq(executions.cronJobId, cronJobs.id))
    .where(
      and(
        eq(cronJobs.workspaceId, auth.workspaceId),
        gte(executions.createdAt, startOfMonth),
      ),
    );

  const sub = await db.query.subscriptions.findFirst({
    where: eq(subscriptions.workspaceId, auth.workspaceId),
  });

  const jobLimit = getJobLimit(workspace.plan);

  return NextResponse.json({
    status: "success",
    data: {
      jobsUsed: jobCount?.value ?? 0,
      jobsLimit: jobLimit === Infinity ? "unlimited" : jobLimit,
      execsThisMonth: execCount?.value ?? 0,
      planName: workspace.plan,
      nextBillingDate: sub?.currentPeriodEnd?.toISOString() ?? null,
    },
  });
}
