import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { z } from "zod";
import { getDb, workspaces, eq } from "@cronkit/db";
import { requireAuth, isAuthError } from "@/lib/api-auth";
import { getStripe } from "@/lib/stripe";

const checkoutSchema = z.object({
  plan: z.enum(["indie", "pro"]),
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

  const parsed = checkoutSchema.safeParse(body);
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
  const workspace = await db.query.workspaces.findFirst({
    where: eq(workspaces.id, auth.workspaceId),
  });

  if (!workspace) {
    return NextResponse.json(
      { status: "fail", message: "Workspace not found", code: "NOT_FOUND" },
      { status: 404 },
    );
  }

  const priceId =
    parsed.data.plan === "indie"
      ? process.env.STRIPE_PRICE_INDIE
      : process.env.STRIPE_PRICE_PRO;

  if (!priceId) {
    return NextResponse.json(
      { status: "fail", message: "Price not configured", code: "INTERNAL_ERROR" },
      { status: 500 },
    );
  }

  const stripe = getStripe();
  const baseUrl = process.env.NEXTAUTH_URL ?? "http://localhost:3000";

  const sessionParams: Record<string, unknown> = {
    mode: "subscription",
    payment_method_types: ["card"],
    line_items: [{ price: priceId, quantity: 1 }],
    success_url: `${baseUrl}/dashboard?checkout=success`,
    cancel_url: `${baseUrl}/dashboard?checkout=cancel`,
    metadata: { workspaceId: auth.workspaceId },
  };

  if (workspace.stripeCustomerId) {
    sessionParams.customer = workspace.stripeCustomerId;
  } else {
    sessionParams.client_reference_id = auth.workspaceId;
  }

  const session = await stripe.checkout.sessions.create(
    sessionParams as Parameters<typeof stripe.checkout.sessions.create>[0],
  );

  return NextResponse.json({
    status: "success",
    data: { url: session.url },
  });
}
