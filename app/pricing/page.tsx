import { PricingGrid } from "@/components/PricingGrid";
import { Reveal } from "@/components/MotionPrimitives";

export default function PricingPage() {
  return (
    <div className="architectural-grid py-16 lg:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-10">
        <Reveal>
          <div className="max-w-2xl space-y-3">
            <span className="font-mono-code text-xs uppercase tracking-widest text-[#b94e24]">
              Stripe-Verified Plans
            </span>
            <h1 className="text-4xl sm:text-5xl font-semibold tracking-tight text-[#111315]">
              Predictable pricing for finance &amp; ops teams.
            </h1>
            <p className="text-base text-[#585c63]">
              Start free with up to 150 rows per preview audit, or subscribe to unlock up to
              10,000+ rows per run and encrypted vault storage.
            </p>
          </div>
        </Reveal>

        <PricingGrid />
      </div>
    </div>
  );
}
