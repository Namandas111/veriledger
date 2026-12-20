import Link from "next/link";
import { Lock, Shield } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t border-[#e2ded5] bg-[#f6f4ef] text-[#585c63]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 md:grid-cols-4 gap-8">
        <div className="md:col-span-2 space-y-3">
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 bg-[#111315] text-[#f6f4ef] flex items-center justify-center font-mono-code text-xs font-semibold">
              VL
            </span>
            <span className="font-semibold text-[#111315]">VeriLedger</span>
          </div>
          <p className="text-sm max-w-md leading-relaxed">
            Deterministic invoice, freight rate, and settlement reconciliation engine.
            Encrypted vault storage with isolated tenant access and zero unverified claims.
          </p>
          <div className="flex items-center gap-2 text-xs font-mono-code text-[#147254]">
            <Shield className="w-3.5 h-3.5" />
            AES-256-GCM Vault · HttpOnly Signed Sessions
          </div>
        </div>

        <div className="space-y-2 text-sm">
          <p className="font-mono-code text-xs uppercase tracking-wider text-[#111315]">
            Platform
          </p>
          <ul className="space-y-1.5">
            <li>
              <Link href="/workspace" className="hover:text-[#111315]">
                Audit Workspace
              </Link>
            </li>
            <li>
              <Link href="/pricing" className="hover:text-[#111315]">
                Subscription Plans
              </Link>
            </li>
            <li>
              <Link href="/admin" className="inline-flex items-center gap-1 hover:text-[#111315]">
                <Lock className="w-3 h-3 text-[#b94e24]" />
                Locked Admin Console
              </Link>
            </li>
          </ul>
        </div>

        <div className="space-y-2 text-sm">
          <p className="font-mono-code text-xs uppercase tracking-wider text-[#111315]">
            Legal & Compliance
          </p>
          <ul className="space-y-1.5">
            <li>
              <Link href="/privacy" className="hover:text-[#111315]">
                Privacy Policy
              </Link>
            </li>
            <li>
              <Link href="/terms" className="hover:text-[#111315]">
                Terms of Service
              </Link>
            </li>
            <li>
              <Link href="/cookies" className="hover:text-[#111315]">
                Cookie Policy & Preferences
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-[#e2ded5] py-5 px-4 sm:px-6 lg:px-8 mx-auto max-w-7xl flex flex-col sm:flex-row items-center justify-between gap-2 text-xs font-mono-code">
        <span>© {new Date().getFullYear()} VeriLedger. All rights reserved.</span>
        <span>Built on Next.js · Encrypted Private Storage · Stripe Billing</span>
      </div>
    </footer>
  );
}
