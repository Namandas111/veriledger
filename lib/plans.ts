export type PlanKey = "free" | "starter" | "growth" | "scale";

export interface PlanDefinition {
  key: Exclude<PlanKey, "free">;
  name: string;
  tagline: string;
  priceMonthlyUsd: number;
  rowLimit: number | null;
  stripeProductId: string;
  stripePriceId: string;
  paymentLinkUrl: string;
  featured?: boolean;
  features: string[];
}

export const STRIPE_PLANS: PlanDefinition[] = [
  {
    key: "starter",
    name: "VeriLedger Starter",
    tagline: "For independent operators auditing weekly carrier & supplier bills.",
    priceMonthlyUsd: 49,
    rowLimit: 500,
    stripeProductId: "prod_VpcVNVoY419ugh",
    stripePriceId:
      process.env.STRIPE_STARTER_PRICE_ID || "price_1UnxGFJN9w0O3PRBg9998Zvj",
    paymentLinkUrl:
      process.env.NEXT_PUBLIC_STRIPE_STARTER_LINK ||
      "https://buy.stripe.com/test_28E7sM9R74cp4BaahL5gc00",
    features: [
      "Up to 500 rows per audit run",
      "Duplicate invoice & math verification",
      "Encrypted audit vault storage",
      "CSV dispute export with formula protection",
    ],
  },
  {
    key: "growth",
    name: "VeriLedger Growth",
    tagline: "For multi-channel brands & finance teams reconciling contracted rates.",
    priceMonthlyUsd: 129,
    rowLimit: 10000,
    stripeProductId: "prod_VpcVHulMRL9thb",
    stripePriceId:
      process.env.STRIPE_GROWTH_PRICE_ID || "price_1UnxGGJN9w0O3PRB8JPiAIw4",
    paymentLinkUrl:
      process.env.NEXT_PUBLIC_STRIPE_GROWTH_LINK ||
      "https://buy.stripe.com/test_9B68wQ0gx5gt0kU2Pj5gc01",
    featured: true,
    features: [
      "Up to 10,000 rows per audit run",
      "Custom contract rate-table rules",
      "Unauthorized surcharge & fee flagging",
      "Settlement gross-to-net payout checks",
    ],
  },
  {
    key: "scale",
    name: "VeriLedger Scale",
    tagline: "For high-volume logistics & finance controllers across multiple entities.",
    priceMonthlyUsd: 249,
    rowLimit: null,
    stripeProductId: "prod_VpcVVGY61AY747",
    stripePriceId:
      process.env.STRIPE_SCALE_PRICE_ID || "price_1UnxGHJN9w0O3PRB6kZij7ii",
    paymentLinkUrl:
      process.env.NEXT_PUBLIC_STRIPE_SCALE_LINK ||
      "https://buy.stripe.com/test_aFa7sM3sJdMZgjSfC55gc02",
    features: [
      "Unlimited rows per audit run",
      "Multi-entity contract rule sets",
      "JSON & CSV batch API ingestion",
      "Full encrypted audit trail retention",
    ],
  },
];

export function getPlanRowLimit(plan: PlanKey): number {
  if (plan === "free") return 150;
  const found = STRIPE_PLANS.find((p) => p.key === plan);
  if (!found) return 150;
  return found.rowLimit ?? Number.MAX_SAFE_INTEGER;
}

export function getPlanByKey(key: string): PlanDefinition | undefined {
  return STRIPE_PLANS.find((p) => p.key === key);
}
