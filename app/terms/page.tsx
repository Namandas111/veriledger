export default function TermsPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 py-16 space-y-6">
      <div className="border-b border-[#e2ded5] pb-4">
        <span className="font-mono-code text-xs uppercase text-[#b94e24]">
          Service Terms
        </span>
        <h1 className="mt-1 text-3xl font-semibold text-[#111315]">Terms of Service</h1>
      </div>

      <div className="space-y-4 text-sm text-[#585c63] leading-relaxed">
        <p>
          By creating a VeriLedger workspace or running audits, you confirm that you have
          authorization to upload and reconcile the invoice, logistics, or settlement
          records you submit.
        </p>
        <h2 className="text-base font-semibold text-[#111315]">1. Subscriptions &amp; Limits</h2>
        <p>
          Paid monthly plans (Starter, Growth, and Scale) govern maximum row volumes per audit
          run and encrypted vault retention. Subscriptions renew monthly via Stripe until
          canceled.
        </p>
        <h2 className="text-base font-semibold text-[#111315]">2. Audit Output Verification</h2>
        <p>
          VeriLedger applies deterministic arithmetic and rule matching based on the contract
          rate tables you configure. Final vendor dispute filings remain subject to your
          internal accounting review and signed carrier/supplier agreements.
        </p>
      </div>
    </div>
  );
}
