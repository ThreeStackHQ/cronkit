import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getDb, workspaces, subscriptions, eq } from "@cronkit/db";
import { getStripe } from "@/lib/stripe";
import type Stripe from "stripe";

export async function POST(request: NextRequest): Promise<NextResponse> {
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!webhookSecret) {
    return NextResponse.json(
      { status: "fail", message: "Webhook secret not configured" },
      { status: 500 },
    );
  }

  const rawBody = await request.text();
  const signature = request.headers.get("stripe-signature");

  if (!signature) {
    return NextResponse.json(
      { status: "fail", message: "Missing stripe-signature header" },
      { status: 400 },
    );
  }

  const stripe = getStripe();
  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    console.error("Webhook signature verification failed:", message);
    return NextResponse.json(
      { status: "fail", message: "Invalid signature" },
      { status: 400 },
    );
  }

  const db = getDb();

  switch (event.type) {
    case "customer.subscription.created":
    case "customer.subscription.updated": {
      const sub = event.data.object as Stripe.Subscription;
      const customerId =
        typeof sub.customer === "string" ? sub.customer : sub.customer.id;

      const priceId = sub.items.data[0]?.price?.id;
      const priceIndie = process.env.STRIPE_PRICE_INDIE;
      const pricePro = process.env.STRIPE_PRICE_PRO;

      let plan: "free" | "indie" | "pro" = "free";
      if (priceId === priceIndie) plan = "indie";
      else if (priceId === pricePro) plan = "pro";

      const workspace = await db.query.workspaces.findFirst({
        where: eq(workspaces.stripeCustomerId, customerId),
      });

      if (workspace) {
        await db
          .update(workspaces)
          .set({ plan, stripeSubscriptionId: sub.id })
          .where(eq(workspaces.id, workspace.id));

        const existingSub = await db.query.subscriptions.findFirst({
          where: eq(subscriptions.workspaceId, workspace.id),
        });

        const subData = {
          tier: plan,
          status: sub.status === "active" ? ("active" as const) : ("incomplete" as const),
          stripeSubscriptionId: sub.id,
          currentPeriodEnd: new Date(sub.current_period_end * 1000),
          updatedAt: new Date(),
        };

        if (existingSub) {
          await db
            .update(subscriptions)
            .set(subData)
            .where(eq(subscriptions.id, existingSub.id));
        } else {
          await db.insert(subscriptions).values({
            workspaceId: workspace.id,
            ...subData,
            createdAt: new Date(),
          });
        }
      }
      break;
    }

    case "customer.subscription.deleted": {
      const sub = event.data.object as Stripe.Subscription;
      const customerId =
        typeof sub.customer === "string" ? sub.customer : sub.customer.id;

      const workspace = await db.query.workspaces.findFirst({
        where: eq(workspaces.stripeCustomerId, customerId),
      });

      if (workspace) {
        await db
          .update(workspaces)
          .set({ plan: "free", stripeSubscriptionId: null })
          .where(eq(workspaces.id, workspace.id));

        await db
          .update(subscriptions)
          .set({
            tier: "free",
            status: "canceled",
            updatedAt: new Date(),
          })
          .where(eq(subscriptions.workspaceId, workspace.id));
      }
      break;
    }

    case "checkout.session.completed": {
      const session = event.data.object as Stripe.Checkout.Session;
      const customerId =
        typeof session.customer === "string"
          ? session.customer
          : session.customer?.id;

      const workspaceId =
        session.metadata?.workspaceId ?? session.client_reference_id;

      if (customerId && workspaceId) {
        await db
          .update(workspaces)
          .set({ stripeCustomerId: customerId })
          .where(eq(workspaces.id, workspaceId));
      }
      break;
    }
  }

  return NextResponse.json({ received: true });
}
