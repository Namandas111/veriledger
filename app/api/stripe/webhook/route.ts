import { NextResponse } from "next/server";
import Stripe from "stripe";
import { STRIPE_PLANS, type PlanKey } from "@/lib/plans";
import {
  getUserByEmail,
  getUserById,
  logSecurityEvent,
  updateUser,
} from "@/lib/storage";

function resolvePlanFromPrice(priceId: string | undefined): PlanKey | null {
  if (!priceId) return null;
  const match = STRIPE_PLANS.find((p) => p.stripePriceId === priceId);
  return match ? match.key : null;
}

export async function POST(request: Request) {
  const secretKey = process.env.STRIPE_SECRET_KEY?.trim();
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET?.trim();
  if (!secretKey || !webhookSecret) {
    return NextResponse.json(
      { error: "Stripe webhook secrets are not configured." },
      { status: 503 }
    );
  }

  const signature = request.headers.get("stripe-signature");
  if (!signature) {
    return NextResponse.json({ error: "Missing Stripe signature." }, { status: 400 });
  }

  const rawBody = await request.text();
  const stripe = new Stripe(secretKey);

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
  } catch {
    return NextResponse.json({ error: "Invalid Stripe signature." }, { status: 400 });
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object as Stripe.Checkout.Session;
    const planMeta = session.metadata?.plan_key as PlanKey | undefined;
    const userId = session.client_reference_id || session.metadata?.user_id;
    const email = session.customer_details?.email || session.customer_email;

    let user = userId ? await getUserById(userId) : null;
    if (!user && email) {
      user = await getUserByEmail(email);
    }

    if (user && planMeta && ["starter", "growth", "scale"].includes(planMeta)) {
      await updateUser({
        ...user,
        plan: planMeta,
        stripeCustomerId:
          typeof session.customer === "string"
            ? session.customer
            : user.stripeCustomerId,
      });
      await logSecurityEvent(
        "PLAN_UPGRADED",
        user.email,
        `Stripe checkout completed for ${planMeta}`
      );
    }
  } else if (event.type === "customer.subscription.deleted") {
    const sub = event.data.object as Stripe.Subscription;
    const priceId = sub.items.data[0]?.price?.id;
    const matchedPlan = resolvePlanFromPrice(priceId);
    await logSecurityEvent(
      "SUBSCRIPTION_CANCELED",
      typeof sub.customer === "string" ? sub.customer : "stripe",
      `Subscription ended (${matchedPlan ?? "unknown"})`
    );
  }

  return NextResponse.json({ received: true });
}
