export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 py-16 space-y-6">
      <div className="border-b border-[#e2ded5] pb-4">
        <span className="font-mono-code text-xs uppercase text-[#b94e24]">
          Compliance &amp; Data Protection
        </span>
        <h1 className="mt-1 text-3xl font-semibold text-[#111315]">Privacy Policy</h1>
      </div>

      <div className="space-y-4 text-sm text-[#585c63] leading-relaxed">
        <p>
          VeriLedger processes account credentials, contract rate tables, and uploaded
          invoice or settlement audit reports solely to perform reconciliation on your
          behalf.
        </p>
        <h2 className="text-base font-semibold text-[#111315]">1. Encryption &amp; Access Control</h2>
        <p>
          Passwords are hashed using per-user salted <code className="font-mono-code">scrypt</code>{" "}
          key derivation. Saved audit reports, rules, and account metadata are encrypted at rest
          with AES-256-GCM inside private, non-public object storage. Every API query enforces
          strict ownership matching against your verified session ID.
        </p>
        <h2 className="text-base font-semibold text-[#111315]">2. Payments</h2>
        <p>
          Subscription payments are processed directly by Stripe. VeriLedger never collects
          or stores raw credit card numbers on its servers.
        </p>
        <h2 className="text-base font-semibold text-[#111315]">3. Retention &amp; Deletion</h2>
        <p>
          You may delete saved audits and contract rules directly inside your{" "}
          <code className="font-mono-code">/workspace</code> at any time. Guest preview audits
          are processed in memory and not stored to the vault.
        </p>
      </div>
    </div>
  );
}
