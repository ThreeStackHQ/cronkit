import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getDb, cronJobs, executions, eq, and, lt, gte, lte, desc } from "@cronkit/db";
import type { Execution } from "@cronkit/db";
import { requireAuth, isAuthError } from "@/lib/api-auth";

export async function GET(
  request: NextRequest,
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

  const searchParams = request.nextUrl.searchParams;
  const cursor = searchParams.get("cursor");
  const status = searchParams.get("status") as Execution["status"] | null;
  const from = searchParams.get("from");
  const to = searchParams.get("to");
  const limit = Math.min(parseInt(searchParams.get("limit") ?? "50", 10), 100);

  const conditions = [eq(executions.cronJobId, params.id)];

  if (cursor) {
    conditions.push(lt(executions.createdAt, new Date(cursor)));
  }

  if (status) {
    conditions.push(eq(executions.status, status));
  }

  if (from) {
    conditions.push(gte(executions.triggeredAt, new Date(from)));
  }

  if (to) {
    conditions.push(lte(executions.triggeredAt, new Date(to)));
  }

  const results = await db.query.executions.findMany({
    where: and(...conditions),
    orderBy: desc(executions.createdAt),
    limit: limit + 1,
  });

  const hasMore = results.length > limit;
  const items = hasMore ? results.slice(0, limit) : results;
  const nextCursor = hasMore && items.length > 0
    ? items[items.length - 1]!.createdAt.toISOString()
    : null;

  return NextResponse.json({
    status: "success",
    data: items,
    cursor: nextCursor,
  });
}
