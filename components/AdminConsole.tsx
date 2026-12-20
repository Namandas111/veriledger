"use client";

import { useEffect, useState } from "react";
import { Lock, LogOut, RefreshCw, ShieldAlert } from "lucide-react";

interface OverviewPayload {
  storageBackend: string;
  totals: {
    users: number;
    auditsStored: number;
    inquiries: number;
    securityEvents: number;
  };
  stripe: {
    secretKeyConfigured: boolean;
    activeSubscriptions: number;
    mrrCents: number;
    productsConfigured: number;
  };
  users: Array<{
    id: string;
    name: string;
    email: string;
    company: string;
    plan: string;
    createdAt: string;
  }>;
  inquiries: Array<{
    id: string;
    name: string;
    email: string;
    company: string;
    monthlyVolume: string;
    message: string;
    createdAt: string;
  }>;
  securityEvents: Array<{
    id: string;
    event: string;
    actor: string;
    detail: string;
    createdAt: string;
  }>;
}

export function AdminConsole({ initiallyUnlocked }: { initiallyUnlocked: boolean }) {
  const [unlocked, setUnlocked] = useState(initiallyUnlocked);
  const [email, setEmail] = useState("");
  const [passcode, setPasscode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<OverviewPayload | null>(null);

  async function loadOverview() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/overview", { cache: "no-store" });
      if (res.status === 401) {
        setUnlocked(false);
        return;
      }
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Failed to load telemetry.");
        return;
      }
      setData(json);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (unlocked) {
      loadOverview();
    }
  }, [unlocked]);

  async function handleUnlock(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, passcode }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Access denied.");
        return;
      }
      setUnlocked(true);
      setPasscode("");
    } catch {
      setError("Network error verifying admin lock.");
    } finally {
      setLoading(false);
    }
  }

  async function handleLock() {
    await fetch("/api/admin/logout", { method: "POST" });
    setUnlocked(false);
    setData(null);
  }

  if (!unlocked) {
    return (
      <div className="mx-auto max-w-md border border-[#111315] bg-white p-8 space-y-6">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 font-mono-code text-[11px] uppercase text-[#b94e24]">
            <Lock className="w-3.5 h-3.5" />
            Restricted Control Plane
          </div>
          <h1 className="text-2xl font-semibold text-[#111315]">
            Admin Panel Locked
          </h1>
          <p className="text-xs text-[#585c63]">
            Protected by scrypt passcode verification, <code className="font-mono-code">SameSite=Strict</code>{" "}
            session cookie, and 5-attempt lockout.
          </p>
        </div>

        <form onSubmit={handleUnlock} className="space-y-4">
          <div>
            <label className="block font-mono-code text-[11px] uppercase text-[#585c63] mb-1">
              Administrator Email
            </label>
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full border border-[#e2ded5] bg-[#f6f4ef] px-3 py-2.5 text-sm"
              placeholder="admin@domain.com"
            />
          </div>

          <div>
            <label className="block font-mono-code text-[11px] uppercase text-[#585c63] mb-1">
              Admin Passcode
            </label>
            <input
              required
              type="password"
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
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
            className="w-full py-2.5 bg-[#111315] text-[#f6f4ef] text-sm font-medium hover:bg-[#b94e24] transition-colors cursor-pointer"
          >
            {loading ? "Verifying..." : "Unlock Admin Console"}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#e2ded5] pb-5">
        <div>
          <span className="font-mono-code text-xs uppercase tracking-widest text-[#147254]">
            Live Production Telemetry · {data?.storageBackend || "loading"}
          </span>
          <h1 className="text-3xl font-semibold text-[#111315]">
            VeriLedger Admin Console
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadOverview}
            className="inline-flex items-center gap-1.5 px-3 py-2 border border-[#e2ded5] bg-white text-xs font-mono-code cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh
          </button>
          <button
            type="button"
            onClick={handleLock}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#111315] text-[#f6f4ef] text-xs font-mono-code hover:bg-[#b94e24] cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Lock Admin
          </button>
        </div>
      </div>

      {data && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="border border-[#e2ded5] bg-white p-4">
              <span className="font-mono-code text-[10px] uppercase text-[#585c63]">
                Registered Users
              </span>
              <span className="mt-1 block text-2xl font-semibold">{data.totals.users}</span>
            </div>
            <div className="border border-[#e2ded5] bg-white p-4">
              <span className="font-mono-code text-[10px] uppercase text-[#585c63]">
                Encrypted Audits
              </span>
              <span className="mt-1 block text-2xl font-semibold">
                {data.totals.auditsStored}
              </span>
            </div>
            <div className="border border-[#e2ded5] bg-white p-4">
              <span className="font-mono-code text-[10px] uppercase text-[#585c63]">
                Inquiries
              </span>
              <span className="mt-1 block text-2xl font-semibold">
                {data.totals.inquiries}
              </span>
            </div>
            <div className="border border-[#e2ded5] bg-white p-4">
              <span className="font-mono-code text-[10px] uppercase text-[#585c63]">
                Active Stripe Subs
              </span>
              <span className="mt-1 block text-2xl font-semibold">
                {data.stripe.activeSubscriptions}
              </span>
            </div>
            <div className="border border-[#e2ded5] bg-white p-4">
              <span className="font-mono-code text-[10px] uppercase text-[#585c63]">
                Verified Stripe MRR
              </span>
              <span className="mt-1 block text-2xl font-semibold text-[#147254]">
                ${(data.stripe.mrrCents / 100).toFixed(2)}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="border border-[#e2ded5] bg-white p-5 space-y-3">
              <h2 className="font-semibold text-sm">Registered Accounts (Real Vault)</h2>
              {data.users.length === 0 ? (
                <p className="text-xs text-[#585c63]">No registered users yet.</p>
              ) : (
                <div className="space-y-2 max-h-72 overflow-y-auto">
                  {data.users.map((u) => (
                    <div
                      key={u.id}
                      className="flex items-center justify-between border border-[#e2ded5] bg-[#f6f4ef] px-3 py-2 text-xs"
                    >
                      <div>
                        <span className="font-medium text-[#111315]">{u.name}</span>{" "}
                        <span className="text-[#585c63]">({u.company})</span>
                        <span className="block font-mono-code text-[11px] text-[#585c63]">
                          {u.email}
                        </span>
                      </div>
                      <span className="font-mono-code text-[10px] uppercase px-2 py-0.5 bg-[#111315] text-[#f6f4ef]">
                        {u.plan}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="border border-[#e2ded5] bg-white p-5 space-y-3">
              <h2 className="font-semibold text-sm">Onboarding Inquiries</h2>
              {data.inquiries.length === 0 ? (
                <p className="text-xs text-[#585c63]">No inquiries submitted yet.</p>
              ) : (
                <div className="space-y-2 max-h-72 overflow-y-auto">
                  {data.inquiries.map((inq) => (
                    <div
                      key={inq.id}
                      className="border border-[#e2ded5] bg-[#f6f4ef] p-3 text-xs space-y-1"
                    >
                      <div className="flex justify-between font-medium text-[#111315]">
                        <span>
                          {inq.name} · {inq.company}
                        </span>
                        <span className="font-mono-code text-[10px] text-[#b94e24]">
                          {inq.monthlyVolume}
                        </span>
                      </div>
                      <p className="font-mono-code text-[11px] text-[#585c63]">{inq.email}</p>
                      <p className="text-[#585c63]">{inq.message}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="border border-[#e2ded5] bg-white p-5 space-y-3">
            <h2 className="font-semibold text-sm inline-flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-[#b94e24]" />
              Security &amp; Audit Events
            </h2>
            {data.securityEvents.length === 0 ? (
              <p className="text-xs text-[#585c63]">No security events logged yet.</p>
            ) : (
              <div className="space-y-1.5 max-h-72 overflow-y-auto font-mono-code text-xs">
                {data.securityEvents.map((ev) => (
                  <div
                    key={ev.id}
                    className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e2ded5] py-1.5"
                  >
                    <span className="text-[#b94e24] font-medium">{ev.event}</span>
                    <span className="text-[#111315]">{ev.actor}</span>
                    <span className="text-[#585c63] flex-1 min-w-[200px]">{ev.detail}</span>
                    <span className="text-[10px] text-[#585c63]">
                      {new Date(ev.createdAt).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
