import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { z } from "zod";
import { parseExpression } from "cron-parser";
import { getDb, cronJobs, workspaces, executions, eq, count, desc } from "@cronkit/db";
import { requireAuth, isAuthError } from "@/lib/api-auth";
import { addCronJob } from "@/lib/queue";
import { getJobLimit } from "@/lib/plan-limits";

const createJobSchema = z.object({
  name: z.string().min(1).max(255),
  url: z.string().url(),
  method: z.enum(["GET", "POST", "PUT", "DELETE", "PATCH"]).default("GET"),
  cronExpression: z.string().min(1),
  timezone: z.string().max(64).default("UTC"),
  headers: z.record(z.string(), z.string()).optional(),
  body: z.string().optional(),
  timeoutMs: z.number().int().min(1000).max(120000).optional(),
  alertEmail: z.string().email().optional(),
});

export async function POST(request: NextRequest): Promise<NextResponse> {
  const auth = await requireAuth();
  if (isAuthError(auth)) return auth;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { status: "fail", message: "Invalid JSON body", code: "VALIDATION_ERROR" },
      { status: 400 },
    );
  }

  const parsed = createJobSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        status: "fail",
        message: "Validation failed",
        code: "VALIDATION_ERROR",
        errors: parsed.error.issues.map((i) => ({
          field: i.path.join("."),
          message: i.message,
        })),
      },
      { status: 422 },
    );
  }

  try {
    parseExpression(parsed.data.cronExpression);
  } catch {
    return NextResponse.json(
      {
        status: "fail",
        message: "Invalid cron expression",
        code: "VALIDATION_ERROR",
        errors: [{ field: "cronExpression", message: "Invalid cron expression" }],
      },
      { status: 422 },
    );
  }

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

  const jobLimit = getJobLimit(workspace.plan);
  const [jobCount] = await db
    .select({ value: count() })
    .from(cronJobs)
    .where(eq(cronJobs.workspaceId, auth.workspaceId));

  if ((jobCount?.value ?? 0) >= jobLimit) {
    return NextResponse.json(
      {
        status: "fail",
        message: `Plan limit reached. ${workspace.plan} plan allows ${jobLimit} jobs.`,
        code: "PLAN_LIMIT_REACHED",
      },
      { status: 403 },
    );
  }

  const nextRun = parseExpression(parsed.data.cronExpression, {
    tz: parsed.data.timezone,
  });

  const [job] = await db
    .insert(cronJobs)
    .values({
      workspaceId: auth.workspaceId,
      name: parsed.data.name,
      url: parsed.data.url,
      method: parsed.data.method,
      cronExpression: parsed.data.cronExpression,
      timezone: parsed.data.timezone,
      headers: parsed.data.headers ?? null,
      body: parsed.data.body ?? null,
      timeoutMs: parsed.data.timeoutMs ?? 30000,
      alertEmail: parsed.data.alertEmail ?? null,
      nextRunAt: nextRun.next().toDate(),
    })
    .returning();

  if (!job) {
    return NextResponse.json(
      { status: "fail", message: "Failed to create job", code: "INTERNAL_ERROR" },
      { status: 500 },
    );
  }

  await addCronJob(job.id, parsed.data.cronExpression, parsed.data.timezone);

  return NextResponse.json({ status: "success", data: job }, { status: 201 });
}

export async function GET(): Promise<NextResponse> {
  const auth = await requireAuth();
  if (isAuthError(auth)) return auth;

  const db = getDb();

  const jobs = await db.query.cronJobs.findMany({
    where: eq(cronJobs.workspaceId, auth.workspaceId),
    orderBy: desc(cronJobs.createdAt),
  });

  const jobsWithLastExecution = await Promise.all(
    jobs.map(async (job) => {
      const lastExec = await db.query.executions.findFirst({
        where: eq(executions.cronJobId, job.id),
        orderBy: desc(executions.createdAt),
      });
      return { ...job, lastExecution: lastExec ?? null };
    }),
  );

  return NextResponse.json({ status: "success", data: jobsWithLastExecution });
}
