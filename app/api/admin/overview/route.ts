import { NextResponse } from "next/server";
import Stripe from "stripe";
import { isAdminAuthenticated } from "@/lib/auth";
import { STRIPE_PLANS } from "@/lib/plans";
import { getAdminOverviewData } from "@/lib/storage";

export async function GET() {
  const authorized = await isAdminAuthenticated();
  if (!authorized) {
    return NextResponse.json({ error: "Admin authorization required." }, { status: 401 });
  }

  const vaultData = await getAdminOverviewData();
  const secretKey = process.env.STRIPE_SECRET_KEY?.trim();

  let stripeSummary: {
    secretKeyConfigured: boolean;
    activeSubscriptions: number;
    mrrCents: number;
    productsConfigured: number;
  } = {
    secretKeyConfigured: false,
    activeSubscriptions: 0,
    mrrCents: 0,
    productsConfigured: STRIPE_PLANS.length,
  };

  if (secretKey) {
    try {
      const stripe = new Stripe(secretKey);
      const subs = await stripe.subscriptions.list({
        status: "active",
        limit: 100,
      });
      const mrrCents = subs.data.reduce((sum, sub) => {
        const item = sub.items.data[0];
        const unit = item?.price?.unit_amount ?? 0;
        const qty = item?.quantity ?? 1;
        return sum + unit * qty;
      }, 0);
      stripeSummary = {
        secretKeyConfigured: true,
        activeSubscriptions: subs.data.length,
        mrrCents,
        productsConfigured: STRIPE_PLANS.length,
      };
    } catch {
      stripeSummary.secretKeyConfigured = true;
    }
  }

  return NextResponse.json({
    ...vaultData,
    stripe: stripeSummary,
    plans: STRIPE_PLANS.map((p) => ({
      key: p.key,
      name: p.name,
      priceMonthlyUsd: p.priceMonthlyUsd,
      stripeProductId: p.stripeProductId,
      stripePriceId: p.stripePriceId,
    })),
  });
}
