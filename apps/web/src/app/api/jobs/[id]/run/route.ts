import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getDb, cronJobs, eq, and } from "@cronkit/db";
import { requireAuth, isAuthError } from "@/lib/api-auth";
import { triggerManualRun } from "@/lib/queue";

export async function POST(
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

  await triggerManualRun(job.id);

  return NextResponse.json(
    { status: "success", message: "Job triggered" },
    { status: 202 },
  );
}
