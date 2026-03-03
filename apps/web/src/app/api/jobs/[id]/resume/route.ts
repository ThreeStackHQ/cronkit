import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

/**
 * POST /api/jobs/[id]/resume — Resume a paused cron job.
 * Integration flow 3: pause → no executions → resume → executions restart
 */
export async function POST(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json(
      { status: "fail", message: "Unauthorized" },
      { status: 401 }
    );
  }

  const jobId = params.id;

  // TODO: Update DB status to "active", re-register BullMQ repeatable job

  return NextResponse.json({
    status: "success",
    data: { jobId, status: "active" },
  });
}
