import { NextRequest, NextResponse } from "next/server";
import { verifyCronSecret } from "@/lib/cron-secret";

/**
 * POST /api/cron/trigger — Called by the scheduler to trigger due jobs.
 *
 * SEC-003: Protected by CRON_SECRET Bearer token with timingSafeEqual.
 */
export async function POST(request: NextRequest) {
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret || cronSecret.length < 32) {
    console.error("CRON_SECRET is not configured or too short");
    return NextResponse.json(
      { status: "fail", message: "Server misconfiguration" },
      { status: 500 }
    );
  }

  const authHeader = request.headers.get("authorization");
  if (!verifyCronSecret(authHeader, cronSecret)) {
    return NextResponse.json(
      { status: "fail", message: "Unauthorized" },
      { status: 401 }
    );
  }

  // TODO: Query DB for due jobs and enqueue into BullMQ

  return NextResponse.json({
    status: "success",
    data: { triggered: 0 },
  });
}
