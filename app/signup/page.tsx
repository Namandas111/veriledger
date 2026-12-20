"use client";

import Link from "next/link";
import { useState } from "react";
import { ShieldCheck } from "lucide-react";

export default function SignupPage() {
  const [name, setName] = useState("");
  const [company, setCompany] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, company, email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to create account.");
        return;
      }
      window.location.href = "/workspace";
    } catch {
      setError("Network error while creating account.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="architectural-grid py-20 px-4">
      <div className="mx-auto max-w-md border border-[#111315] bg-white p-8 space-y-6">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 font-mono-code text-[11px] uppercase text-[#147254]">
            <ShieldCheck className="w-3.5 h-3.5" />
            Private Tenant Vault
          </div>
          <h1 className="text-2xl font-semibold text-[#111315]">
            Create your VeriLedger account
          </h1>
          <p className="text-xs text-[#585c63]">
            Passwords are scrypt-hashed with per-user salts; saved reports are AES-256-GCM encrypted.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block font-mono-code text-[11px] uppercase text-[#585c63] mb-1">
              Full Name
            </label>
            <input
              required
              minLength={2}
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full border border-[#e2ded5] bg-[#f6f4ef] px-3 py-2.5 text-sm"
              placeholder="Alex Rivera"
            />
          </div>

          <div>
            <label className="block font-mono-code text-[11px] uppercase text-[#585c63] mb-1">
              Company / Team
            </label>
            <input
              required
              minLength={2}
              type="text"
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              className="w-full border border-[#e2ded5] bg-[#f6f4ef] px-3 py-2.5 text-sm"
              placeholder="Northstar Logistics"
            />
          </div>

          <div>
            <label className="block font-mono-code text-[11px] uppercase text-[#585c63] mb-1">
              Work Email
            </label>
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full border border-[#e2ded5] bg-[#f6f4ef] px-3 py-2.5 text-sm"
              placeholder="finance@company.com"
            />
          </div>

          <div>
            <label className="block font-mono-code text-[11px] uppercase text-[#585c63] mb-1">
              Password (min 10 chars)
            </label>
            <input
              required
              minLength={10}
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full border border-[#e2ded5] bg-[#f6f4ef] px-3 py-2.5 text-sm"
              placeholder="At least 10 characters"
            />
          </div>

          {error && (
            <div className="border border-[#b94e24] bg-[#b94e24]/10 px-3 py-2 text-xs text-[#8f3817]">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 bg-[#111315] text-[#f6f4ef] text-sm font-medium hover:bg-[#b94e24] transition-colors cursor-pointer disabled:opacity-60"
          >
            {loading ? "Provisioning vault..." : "Create Account"}
          </button>
        </form>

        <p className="text-xs text-[#585c63] text-center">
          Already registered?{" "}
          <Link href="/login" className="text-[#111315] underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
