import { NextRequest, NextResponse } from "next/server";
import { getExcessJobCount, getPlanFromPriceId } from "@/lib/plan-limits";

/**
 * POST /api/webhooks/stripe — Stripe webhook handler.
 *
 * SEC-006: On downgrade, enforce plan limits by pausing excess jobs.
 *
 * Integration flow 4: Stripe upgrade → jobsLimit increases → extra jobs can be created
 */
export async function POST(request: NextRequest) {
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!webhookSecret) {
    return NextResponse.json(
      { status: "fail", message: "Webhook secret not configured" },
      { status: 500 }
    );
  }

  // Read the raw body for Stripe signature verification
  const rawBody = await request.text();
  const signature = request.headers.get("stripe-signature");

  if (!signature) {
    return NextResponse.json(
      { status: "fail", message: "Missing stripe-signature header" },
      { status: 400 }
    );
  }

  // TODO: In production, verify signature with Stripe SDK:
  // const event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);

  let event: { type: string; data: { object: Record<string, unknown> } };
  try {
    event = JSON.parse(rawBody) as typeof event;
  } catch {
    return NextResponse.json(
      { status: "fail", message: "Invalid JSON" },
      { status: 400 }
    );
  }

  switch (event.type) {
    case "customer.subscription.updated": {
      const subscription = event.data.object;
      const priceId = (subscription.items as { data?: Array<{ price?: { id?: string } }> })
        ?.data?.[0]?.price?.id ?? null;

      // SEC-006: On downgrade, enforce plan limits
      const newPlan = getPlanFromPriceId(priceId ?? null);

      // TODO: Query DB for workspace job count
      const currentJobCount = 0;
      const excess = getExcessJobCount(newPlan, currentJobCount);

      if (excess > 0) {
        // TODO: Pause the N most recently created jobs to bring within limits
        console.log(`Plan downgrade detected. Need to pause ${excess} excess jobs.`);
      }

      break;
    }

    case "customer.subscription.deleted": {
      // Subscription canceled — downgrade to free plan
      // TODO: Enforce free plan limits (3 jobs)
      break;
    }

    default:
      // Unhandled event type
      break;
  }

  return NextResponse.json({ status: "success", received: true });
}
