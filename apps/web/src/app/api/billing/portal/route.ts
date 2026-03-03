import { NextResponse } from "next/server";
import { getDb, workspaces, eq } from "@cronkit/db";
import { requireAuth, isAuthError } from "@/lib/api-auth";
import { getStripe } from "@/lib/stripe";

export async function GET(): Promise<NextResponse> {
  const auth = await requireAuth();
  if (isAuthError(auth)) return auth;

  const db = getDb();
  const workspace = await db.query.workspaces.findFirst({
    where: eq(workspaces.id, auth.workspaceId),
  });

  if (!workspace?.stripeCustomerId) {
    return NextResponse.json(
      { status: "fail", message: "No billing account found", code: "NOT_FOUND" },
      { status: 404 },
    );
  }

  const stripe = getStripe();
  const baseUrl = process.env.NEXTAUTH_URL ?? "http://localhost:3000";

  const portalSession = await stripe.billingPortal.sessions.create({
    customer: workspace.stripeCustomerId,
    return_url: `${baseUrl}/dashboard`,
  });

  return NextResponse.json({
    status: "success",
    data: { url: portalSession.url },
  });
}
