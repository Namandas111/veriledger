"use client";

import { useState } from "react";
import { ArrowUpRight, Check } from "lucide-react";
import { STRIPE_PLANS } from "@/lib/plans";

export function PricingGrid() {
  const [busyPlan, setBusyPlan] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function startCheckout(planKey: "starter" | "growth" | "scale") {
    setBusyPlan(planKey);
    setError(null);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planKey }),
      });
      const data = await res.json();
      if (!res.ok || !data.url) {
        setError(data.error || "Unable to open Stripe checkout.");
        return;
      }
      window.location.href = data.url;
    } catch {
      setError("Network error connecting to Stripe.");
    } finally {
      setBusyPlan(null);
    }
  }

  return (
    <div className="space-y-4">
      {error && (
        <div className="border border-[#b94e24] bg-[#b94e24]/10 px-4 py-2 text-xs text-[#8f3817]">
          {error}
        </div>
      )}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {STRIPE_PLANS.map((plan) => (
          <div
            key={plan.key}
            className={`flex flex-col justify-between border p-6 transition-transform duration-300 hover:-translate-y-1 ${
              plan.featured
                ? "border-[#111315] bg-[#111315] text-[#f6f4ef]"
                : "border-[#e2ded5] bg-white text-[#111315]"
            }`}
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`font-mono-code text-[11px] uppercase tracking-wider ${
                    plan.featured ? "text-[#b94e24]" : "text-[#585c63]"
                  }`}
                >
                  {plan.key}
                </span>
                {plan.featured && (
                  <span className="px-2 py-0.5 bg-[#b94e24] text-white font-mono-code text-[10px] uppercase">
                    Recommended
                  </span>
                )}
              </div>

              <h3 className="mt-3 text-xl font-semibold">{plan.name}</h3>
              <p
                className={`mt-1.5 text-sm leading-relaxed ${
                  plan.featured ? "text-[#c8c5bd]" : "text-[#585c63]"
                }`}
              >
                {plan.tagline}
              </p>

              <div className="mt-6 pb-6 border-b border-current/15 flex items-baseline gap-1.5">
                <span className="text-4xl font-semibold tracking-tight">
                  ${plan.priceMonthlyUsd}
                </span>
                <span className="font-mono-code text-xs opacity-70">/ month</span>
              </div>

              <ul className="mt-6 space-y-2.5 text-sm">
                {plan.features.map((feat) => (
                  <li key={feat} className="flex items-start gap-2.5">
                    <Check
                      className={`w-4 h-4 mt-0.5 shrink-0 ${
                        plan.featured ? "text-[#32c48d]" : "text-[#147254]"
                      }`}
                    />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-8 space-y-2">
              <button
                type="button"
                disabled={busyPlan !== null}
                onClick={() => startCheckout(plan.key)}
                className={`w-full inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-medium transition-colors cursor-pointer disabled:opacity-60 ${
                  plan.featured
                    ? "bg-[#b94e24] text-white hover:bg-[#cf5b2e]"
                    : "bg-[#111315] text-[#f6f4ef] hover:bg-[#b94e24]"
                }`}
              >
                {busyPlan === plan.key ? "Opening Stripe..." : `Subscribe · $${plan.priceMonthlyUsd}/mo`}
                <ArrowUpRight className="w-4 h-4" />
              </button>
              <p className="text-center font-mono-code text-[10px] opacity-60">
                Stripe Checkout · Cancel anytime
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
