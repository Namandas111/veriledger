"use client";

import Link from "next/link";
import { useState } from "react";
import { Lock } from "lucide-react";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Sign-in failed.");
        return;
      }
      window.location.href = "/workspace";
    } catch {
      setError("Network error during sign-in.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="architectural-grid py-20 px-4">
      <div className="mx-auto max-w-md border border-[#111315] bg-white p-8 space-y-6">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 font-mono-code text-[11px] uppercase text-[#b94e24]">
            <Lock className="w-3.5 h-3.5" />
            Encrypted Session
          </div>
          <h1 className="text-2xl font-semibold text-[#111315]">
            Sign in to VeriLedger
          </h1>
          <p className="text-xs text-[#585c63]">
            Access your private encrypted audit reports and saved contract rules.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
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
              placeholder="you@company.com"
            />
          </div>

          <div>
            <label className="block font-mono-code text-[11px] uppercase text-[#585c63] mb-1">
              Password
            </label>
            <input
              required
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full border border-[#e2ded5] bg-[#f6f4ef] px-3 py-2.5 text-sm"
              placeholder="••••••••••••"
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
            {loading ? "Verifying..." : "Sign in"}
          </button>
        </form>

        <p className="text-xs text-[#585c63] text-center">
          No account yet?{" "}
          <Link href="/signup" className="text-[#111315] underline">
            Create an encrypted workspace
          </Link>
        </p>
      </div>
    </div>
  );
}
