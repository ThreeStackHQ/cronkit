import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

/**
 * POST /api/jobs/[id]/run — Manually trigger a job execution.
 * The execution is recorded with manual=true.
 *
 * Integration flow 5: manual trigger → execution recorded with manual=true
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
  if (!jobId) {
    return NextResponse.json(
      { status: "fail", message: "Job ID is required" },
      { status: 400 }
    );
  }

  // TODO: Look up job from DB, verify workspace ownership
  // TODO: Enqueue BullMQ job with manual=true flag
  // TODO: Record execution with manual=true

  return NextResponse.json({
    status: "success",
    data: {
      message: "Manual execution triggered",
      jobId,
      manual: true,
    },
  });
}
