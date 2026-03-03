import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getDb, cronJobs, executions, eq, and } from "@cronkit/db";
import { requireAuth, isAuthError } from "@/lib/api-auth";

export async function GET(
  _request: NextRequest,
  { params }: { params: { id: string; execId: string } },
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

  const execution = await db.query.executions.findFirst({
    where: and(
      eq(executions.id, params.execId),
      eq(executions.cronJobId, params.id),
    ),
  });

  if (!execution) {
    return NextResponse.json(
      { status: "fail", message: "Execution not found", code: "NOT_FOUND" },
      { status: 404 },
    );
  }

  return NextResponse.json({ status: "success", data: execution });
}
