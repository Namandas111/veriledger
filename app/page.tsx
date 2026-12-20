import Link from "next/link";
import { ArrowRight, CheckCircle2, FileCheck2, Lock, ShieldCheck, Layers } from "lucide-react";
import { ScrollLedger3D } from "@/components/ScrollLedger3D";
import { Reveal } from "@/components/MotionPrimitives";
import { AuditWorkbench } from "@/components/AuditWorkbench";
import { PricingGrid } from "@/components/PricingGrid";
import { InquiryForm } from "@/components/InquiryForm";

const AUDIT_STAGES = [
  {
    code: "01",
    title: "Schema & Currency Normalization",
    desc: "Parses RFC-4180 CSV and JSON exports into exact integer-cent ledger rows—eliminating floating-point rounding drift across unit rates, taxes, and processor fees.",
  },
  {
    code: "02",
    title: "Contract Rate & Surcharge Matrix",
    desc: "Cross-checks every billed SKU, freight lane, or service code against your negotiated rate caps and explicitly rejects unapproved fuel, dimensional, or manual surcharges.",
  },
  {
    code: "03",
    title: "Duplicate & Gross-to-Net Detection",
    desc: "Flags duplicate vendor invoice IDs across batches, validates subtotal + fee + tax arithmetic, and detects settlement payout gaps against contracted basis-point caps.",
  },
  {
    code: "04",
    title: "AES-256-GCM Encrypted Vault",
    desc: "Authenticated accounts persist rules and audit reports inside tenant-isolated private storage encrypted at rest, with formula-safe CSV dispute exports.",
  },
];

export default function HomePage() {
  return (
    <div className="relative">
      {/* Hero + Sticky Scroll-Driven 3D Stage */}
      <section className="relative architectural-grid border-b border-[#e2ded5]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-6 space-y-8">
              <Reveal>
                <div className="inline-flex items-center gap-2 border border-[#e2ded5] bg-white px-3 py-1.5 font-mono-code text-[11px] uppercase tracking-wider text-[#111315]">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-pulse-ring absolute inline-flex h-full w-full rounded-full bg-[#147254]" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-[#147254]" />
                  </span>
                  Deterministic B2B Ledger &amp; Rate Auditor
                </div>
              </Reveal>

              <Reveal delayMs={80}>
                <h1 className="text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-tight leading-[1.06] text-[#111315]">
                  Catch billing overcharges before your books close.
                </h1>
              </Reveal>

              <Reveal delayMs={160}>
                <p className="text-base sm:text-lg text-[#585c63] leading-relaxed max-w-xl">
                  VeriLedger reconciles carrier invoices, vendor rate cards, and payment
                  gateway settlements row by row—pinpointing duplicate bills, unauthorized
                  surcharges, and payout variances with integer-cent accuracy.
                </p>
              </Reveal>

              <Reveal delayMs={240}>
                <div className="flex flex-wrap items-center gap-3">
                  <a
                    href="#engine"
                    className="inline-flex items-center gap-2 px-5 py-3 bg-[#111315] text-[#f6f4ef] text-sm font-medium hover:bg-[#b94e24] transition-colors duration-300"
                  >
                    Run a Live Audit
                    <ArrowRight className="w-4 h-4" />
                  </a>
                  <Link
                    href="/pricing"
                    className="inline-flex items-center gap-2 px-5 py-3 border border-[#111315] bg-white text-[#111315] text-sm font-medium hover:bg-[#f6f4ef] transition-colors"
                  >
                    View Plans ($49–$249/mo)
                  </Link>
                </div>
              </Reveal>

              <Reveal delayMs={320}>
                <div className="pt-4 border-t border-[#e2ded5] grid grid-cols-3 gap-4 text-xs">
                  <div>
                    <span className="block font-mono-code text-[10px] uppercase text-[#585c63]">
                      Checks Executed
                    </span>
                    <span className="mt-0.5 block font-semibold text-[#111315]">
                      5 Deterministic Rules
                    </span>
                  </div>
                  <div>
                    <span className="block font-mono-code text-[10px] uppercase text-[#585c63]">
                      Vault Encryption
                    </span>
                    <span className="mt-0.5 block font-semibold text-[#147254]">
                      AES-256-GCM Private
                    </span>
                  </div>
                  <div>
                    <span className="block font-mono-code text-[10px] uppercase text-[#585c63]">
                      Dispute Export
                    </span>
                    <span className="mt-0.5 block font-semibold text-[#111315]">
                      Formula-Safe CSV
                    </span>
                  </div>
                </div>
              </Reveal>

              {/* Scroll-synced architectural stages */}
              <div id="architecture" className="pt-10 space-y-5">
                <div className="font-mono-code text-xs uppercase tracking-widest text-[#b94e24]">
                  Scroll Architecture · 4-Layer Verification
                </div>
                {AUDIT_STAGES.map((stage, i) => (
                  <Reveal key={stage.code} delayMs={i * 70}>
                    <div className="border border-[#e2ded5] bg-white p-5 transition-colors hover:border-[#111315]">
                      <div className="flex items-center gap-3">
                        <span className="font-mono-code text-xs px-2 py-0.5 bg-[#111315] text-[#f6f4ef]">
                          {stage.code}
                        </span>
                        <h2 className="text-base font-semibold text-[#111315]">
                          {stage.title}
                        </h2>
                      </div>
                      <p className="mt-2.5 text-sm text-[#585c63] leading-relaxed">
                        {stage.desc}
                      </p>
                    </div>
                  </Reveal>
                ))}
              </div>
            </div>

            {/* Sticky 3D WebGL Canvas */}
            <div className="lg:col-span-6 lg:sticky lg:top-24 border border-[#e2ded5] bg-white/90 p-5 shadow-sm">
              <ScrollLedger3D />
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Live Audit Engine */}
      <section id="engine" className="border-b border-[#e2ded5] bg-[#f6f4ef] py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8">
          <Reveal>
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div>
                <span className="font-mono-code text-xs uppercase tracking-widest text-[#b94e24]">
                  Live Reconciliation Engine
                </span>
                <h2 className="mt-2 text-3xl sm:text-4xl font-semibold tracking-tight text-[#111315]">
                  Test with your own CSV or our sample fixture.
                </h2>
              </div>
              <Link
                href="/workspace"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[#111315] underline underline-offset-4 hover:text-[#b94e24]"
              >
                Open Full Encrypted Workspace
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </Reveal>

          <AuditWorkbench compact />
        </div>
      </section>

      {/* Security & Data Isolation Section */}
      <section className="architectural-grid-dark bg-[#111315] text-[#f6f4ef] py-16 lg:py-20 border-b border-[#262a2e]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-10">
          <Reveal>
            <div className="max-w-2xl space-y-3">
              <span className="font-mono-code text-xs uppercase tracking-widest text-[#b94e24]">
                Zero-Leak Data Security
              </span>
              <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight">
                Isolated tenant storage built for sensitive financial ledgers.
              </h2>
              <p className="text-sm sm:text-base text-[#b8b5ad] leading-relaxed">
                Every user record, rate table, and audit report is encrypted with AES-256-GCM
                before touching private storage, gated behind HMAC-signed{" "}
                <code className="font-mono-code text-[#f6f4ef]">HttpOnly</code> cookies.
              </p>
            </div>
          </Reveal>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Reveal delayMs={60}>
              <div className="border border-[#2b3036] bg-[#16191d] p-6 space-y-3">
                <ShieldCheck className="w-6 h-6 text-[#32c48d]" />
                <h3 className="text-lg font-semibold">Tenant-Scoped Queries</h3>
                <p className="text-sm text-[#a6a39b] leading-relaxed">
                  Every API route derives ownership strictly from verified session tokens and
                  rejects cross-tenant reads or deletions at the storage boundary.
                </p>
              </div>
            </Reveal>

            <Reveal delayMs={140}>
              <div className="border border-[#2b3036] bg-[#16191d] p-6 space-y-3">
                <Lock className="w-6 h-6 text-[#b94e24]" />
                <h3 className="text-lg font-semibold">Locked Admin Console</h3>
                <p className="text-sm text-[#a6a39b] leading-relaxed">
                  Administrative telemetry requires a dedicated admin email, scrypt-verified
                  passcode, <code className="font-mono-code">SameSite=Strict</code> cookie, and
                  brute-force lockout.
                </p>
              </div>
            </Reveal>

            <Reveal delayMs={220}>
              <div className="border border-[#2b3036] bg-[#16191d] p-6 space-y-3">
                <Layers className="w-6 h-6 text-[#f6f4ef]" />
                <h3 className="text-lg font-semibold">Salted Scrypt &amp; CSV Guard</h3>
                <p className="text-sm text-[#a6a39b] leading-relaxed">
                  Passwords use unique per-user salts with constant-time comparison, and
                  exported dispute CSVs neutralize spreadsheet formula injection.
                </p>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section className="py-16 lg:py-20 border-b border-[#e2ded5] bg-[#f6f4ef]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8">
          <Reveal>
            <div className="max-w-2xl space-y-2">
              <span className="font-mono-code text-xs uppercase tracking-widest text-[#b94e24]">
                Transparent Stripe Subscriptions
              </span>
              <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight text-[#111315]">
                Simple plans scaled to audit volume.
              </h2>
              <p className="text-sm sm:text-base text-[#585c63]">
                Billed monthly through Stripe. Upgrade or cancel anytime from your billing portal.
              </p>
            </div>
          </Reveal>

          <PricingGrid />
        </div>
      </section>

      {/* Enterprise Onboarding Form */}
      <section className="py-16 lg:py-20 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-5 space-y-4">
            <Reveal>
              <span className="font-mono-code text-xs uppercase tracking-widest text-[#147254]">
                Direct Onboarding
              </span>
              <h2 className="mt-2 text-3xl font-semibold tracking-tight text-[#111315]">
                Need custom carrier or ERP rate rules?
              </h2>
              <p className="text-sm text-[#585c63] leading-relaxed">
                Send your monthly invoice volume and contract structure. Submissions are
                encrypted in our private vault and visible only inside the locked admin console.
              </p>
              <ul className="space-y-2 pt-2 text-sm text-[#111315]">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#147254]" />
                  Custom SKU &amp; zone rate-card mapping
                </li>
                <li className="flex items-center gap-2">
                  <FileCheck2 className="w-4 h-4 text-[#147254]" />
                  Multi-gateway settlement fee verification
                </li>
              </ul>
            </Reveal>
          </div>

          <div className="lg:col-span-7">
            <InquiryForm />
          </div>
        </div>
      </section>
    </div>
  );
}
