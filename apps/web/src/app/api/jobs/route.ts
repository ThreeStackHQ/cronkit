import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";
import { assertSafeUrl } from "@/lib/ssrf";
import { validateHeaders } from "@/lib/validate-headers";
import { isWithinJobLimit, getPlanFromPriceId } from "@/lib/plan-limits";

/**
 * POST /api/jobs — Create a new cron job.
 *
 * SEC-001: SSRF check on URL
 * SEC-004: Rate limited per workspace
 * SEC-005: Header injection validation
 * SEC-006: Plan limits enforcement
 */

const createJobSchema = z.object({
  workspaceId: z.string().uuid(),
  name: z.string().min(1).max(255),
  description: z.string().max(1000).optional(),
  schedule: z.string().min(1).max(100),
  url: z.string().url().max(2048),
  method: z.enum(["GET", "POST", "PUT", "PATCH", "DELETE", "HEAD"]).default("GET"),
  headers: z.record(z.string()).optional(),
  body: z.string().max(64_000).optional(),
  timeoutSeconds: z.number().int().min(1).max(120).default(30),
});

export async function POST(request: NextRequest) {
  // Auth check
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json(
      { status: "fail", message: "Unauthorized" },
      { status: 401 }
    );
  }

  // Parse body
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { status: "fail", message: "Invalid JSON body" },
      { status: 400 }
    );
  }

  const parsed = createJobSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        status: "fail",
        message: "Validation failed",
        errors: parsed.error.flatten().fieldErrors,
      },
      { status: 422 }
    );
  }

  const data = parsed.data;

  // SEC-004: Rate limiting per workspace
  const rateResult = checkRateLimit(`jobs:create:${data.workspaceId}`);
  if (!rateResult.allowed) {
    return NextResponse.json(
      { status: "fail", message: "Rate limit exceeded", retryAfterMs: rateResult.retryAfterMs },
      { status: 429 }
    );
  }

  // SEC-001: SSRF protection
  const ssrfCheck = await assertSafeUrl(data.url);
  if (!ssrfCheck.ok) {
    return NextResponse.json(
      { status: "fail", message: `URL blocked: ${ssrfCheck.reason}` },
      { status: 422 }
    );
  }

  // SEC-005: Header injection validation
  if (data.headers) {
    const headerCheck = validateHeaders(data.headers);
    if (!headerCheck.ok) {
      return NextResponse.json(
        { status: "fail", message: headerCheck.reason },
        { status: 422 }
      );
    }
  }

  // SEC-006: Plan limits enforcement
  // In production, query DB for current job count and subscription
  // For now, demonstrate the pattern:
  const currentJobCount = 0; // TODO: query DB
  const priceId = null; // TODO: query subscription
  const plan = getPlanFromPriceId(priceId);

  if (!isWithinJobLimit(plan, currentJobCount)) {
    return NextResponse.json(
      {
        status: "fail",
        message: `Plan limit reached. ${plan} plan allows ${plan === "free" ? 3 : 20} jobs.`,
        code: "PLAN_LIMIT_EXCEEDED",
      },
      { status: 403 }
    );
  }

  // TODO: Insert into DB and register BullMQ repeatable job
  return NextResponse.json(
    {
      status: "success",
      data: { message: "Job creation validated — DB insert pending implementation" },
    },
    { status: 201 }
  );
}

export async function GET(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json(
      { status: "fail", message: "Unauthorized" },
      { status: 401 }
    );
  }

  const workspaceId = request.nextUrl.searchParams.get("workspaceId");
  if (!workspaceId) {
    return NextResponse.json(
      { status: "fail", message: "workspaceId query parameter is required" },
      { status: 400 }
    );
  }

  // TODO: Query DB for jobs in workspace
  return NextResponse.json({ status: "success", data: [] });
}
