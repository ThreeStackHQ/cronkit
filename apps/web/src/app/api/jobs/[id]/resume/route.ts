import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getDb, cronJobs, eq, and } from "@cronkit/db";
import { requireAuth, isAuthError } from "@/lib/api-auth";
import { resumeJob } from "@/lib/queue";

export async function POST(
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

  await resumeJob(existing.id, existing.cronExpression, existing.timezone);

  const [updated] = await db
    .update(cronJobs)
    .set({ isPaused: false, updatedAt: new Date() })
    .where(eq(cronJobs.id, params.id))
    .returning();

  return NextResponse.json({ status: "success", data: updated });
}
