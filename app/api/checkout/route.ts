import { NextResponse } from "next/server";
import Stripe from "stripe";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { getPlanByKey } from "@/lib/plans";

const checkoutSchema = z.object({
  planKey: z.enum(["starter", "growth", "scale"]),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = checkoutSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid subscription plan." }, { status: 400 });
    }

    const plan = getPlanByKey(parsed.data.planKey);
    if (!plan) {
      return NextResponse.json({ error: "Plan not found." }, { status: 404 });
    }

    const user = await getSessionUser();
    const secretKey = process.env.STRIPE_SECRET_KEY?.trim();

    if (secretKey) {
      const stripe = new Stripe(secretKey);
      const origin =
        process.env.NEXT_PUBLIC_APP_URL?.trim() ||
        request.headers.get("origin") ||
        "http://localhost:3000";

      const session = await stripe.checkout.sessions.create({
        mode: "subscription",
        line_items: [{ price: plan.stripePriceId, quantity: 1 }],
        allow_promotion_codes: true,
        success_url: `${origin}/workspace?checkout=success&plan=${plan.key}`,
        cancel_url: `${origin}/pricing?checkout=canceled`,
        client_reference_id: user?.id,
        customer_email: user?.email,
        metadata: {
          plan_key: plan.key,
          user_id: user?.id ?? "guest",
        },
      });

      if (session.url) {
        return NextResponse.json({ url: session.url, mode: "checkout_session" });
      }
    }

    return NextResponse.json({
      url: plan.paymentLinkUrl,
      mode: "payment_link",
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to initialize Stripe checkout." },
      { status: 500 }
    );
  }
}
