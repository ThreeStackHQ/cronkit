import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { z } from "zod";
import { parseExpression } from "cron-parser";
import { getDb, cronJobs, eq, and } from "@cronkit/db";
import { requireAuth, isAuthError } from "@/lib/api-auth";
import { addCronJob, removeCronJob } from "@/lib/queue";

const updateJobSchema = z.object({
  name: z.string().min(1).max(255).optional(),
  url: z.string().url().optional(),
  method: z.enum(["GET", "POST", "PUT", "DELETE", "PATCH"]).optional(),
  cronExpression: z.string().min(1).optional(),
  timezone: z.string().max(64).optional(),
  headers: z.record(z.string(), z.string()).optional(),
  body: z.string().nullable().optional(),
  timeoutMs: z.number().int().min(1000).max(120000).optional(),
  alertEmail: z.string().email().nullable().optional(),
  isPaused: z.boolean().optional(),
});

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

  return NextResponse.json({ status: "success", data: job });
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } },
): Promise<NextResponse> {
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

  const parsed = updateJobSchema.safeParse(body);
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

  const db = getDb();

  const existing = await db.query.cronJobs.findFirst({
    where: and(
      eq(cronJobs.id, params.id),
      eq(cronJobs.workspaceId, auth.workspaceId),
    ),
  });

  if (!existing) {
    return NextResponse.json(
      { status: "fail", message: "Job not found", code: "NOT_FOUND" },
      { status: 404 },
    );
  }

  if (parsed.data.cronExpression) {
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
  }

  const updateData: Record<string, unknown> = {
    ...parsed.data,
    updatedAt: new Date(),
  };

  if (parsed.data.cronExpression || parsed.data.timezone) {
    const expr = parsed.data.cronExpression ?? existing.cronExpression;
    const tz = parsed.data.timezone ?? existing.timezone;
    const nextRun = parseExpression(expr, { tz });
    updateData.nextRunAt = nextRun.next().toDate();
  }

  const [updated] = await db
    .update(cronJobs)
    .set(updateData)
    .where(
      and(
        eq(cronJobs.id, params.id),
        eq(cronJobs.workspaceId, auth.workspaceId),
      ),
    )
    .returning();

  if (!updated) {
    return NextResponse.json(
      { status: "fail", message: "Failed to update job", code: "INTERNAL_ERROR" },
      { status: 500 },
    );
  }

  const cronExpr = updated.cronExpression;
  const tz = updated.timezone;

  if (updated.isPaused) {
    await removeCronJob(updated.id);
  } else {
    await removeCronJob(updated.id);
    await addCronJob(updated.id, cronExpr, tz);
  }

  return NextResponse.json({ status: "success", data: updated });
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: { id: string } },
): Promise<NextResponse> {
  const auth = await requireAuth();
  if (isAuthError(auth)) return auth;

  const db = getDb();

  const existing = await db.query.cronJobs.findFirst({
    where: and(
      eq(cronJobs.id, params.id),
      eq(cronJobs.workspaceId, auth.workspaceId),
    ),
  });

  if (!existing) {
    return NextResponse.json(
      { status: "fail", message: "Job not found", code: "NOT_FOUND" },
      { status: 404 },
    );
  }

  await removeCronJob(existing.id);

  await db
    .delete(cronJobs)
    .where(
      and(
        eq(cronJobs.id, params.id),
        eq(cronJobs.workspaceId, auth.workspaceId),
      ),
    );

  return new NextResponse(null, { status: 204 });
}
