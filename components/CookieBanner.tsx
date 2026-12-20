"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Cookie, SlidersHorizontal, X } from "lucide-react";

function readCookie(name: string): string | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie
    .split("; ")
    .find((row) => row.startsWith(`${name}=`));
  return match ? decodeURIComponent(match.split("=").slice(1).join("=")) : null;
}

export function CookieBanner() {
  const [visible, setVisible] = useState(false);
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [preferences, setPreferences] = useState(true);
  const [analytics, setAnalytics] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const existing = readCookie("vl_cookie_consent");
    if (!existing) {
      setVisible(true);
    }
  }, []);

  async function saveConsent(prefs: boolean, usage: boolean) {
    setSaving(true);
    try {
      await fetch("/api/cookies", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          necessary: true,
          preferences: prefs,
          analytics: usage,
        }),
      });
      setVisible(false);
      setCustomizeOpen(false);
    } finally {
      setSaving(false);
    }
  }

  if (!visible) return null;

  return (
    <div
      role="dialog"
      aria-label="Cookie consent"
      className="fixed bottom-4 left-4 right-4 md:left-auto md:right-6 md:max-w-md z-50 border border-[#111315] bg-[#ffffff] shadow-xl p-5"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-[#111315]">
          <Cookie className="w-4 h-4 text-[#b94e24]" />
          Cookie & Session Controls
        </div>
        <button
          type="button"
          onClick={() => saveConsent(false, false)}
          aria-label="Reject non-essential cookies"
          className="text-[#585c63] hover:text-[#111315]"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <p className="mt-2 text-xs text-[#585c63] leading-relaxed">
        VeriLedger uses strictly necessary <code className="font-mono-code">HttpOnly</code>{" "}
        session cookies for authentication and admin protection. Choose whether to allow
        workspace preference or diagnostic telemetry cookies.{" "}
        <Link href="/cookies" className="underline text-[#111315]">
          Read Cookie Policy
        </Link>
        .
      </p>

      {customizeOpen && (
        <div className="mt-3 pt-3 border-t border-[#e2ded5] space-y-2.5 text-xs">
          <label className="flex items-center justify-between">
            <span className="font-medium text-[#111315]">
              Strictly Necessary (Auth & Security)
            </span>
            <span className="font-mono-code text-[#147254]">ALWAYS ON</span>
          </label>
          <label className="flex items-center justify-between cursor-pointer">
            <span className="text-[#585c63]">Workspace Preferences</span>
            <input
              type="checkbox"
              checked={preferences}
              onChange={(e) => setPreferences(e.target.checked)}
              className="accent-[#111315]"
            />
          </label>
          <label className="flex items-center justify-between cursor-pointer">
            <span className="text-[#585c63]">Diagnostic Performance Telemetry</span>
            <input
              type="checkbox"
              checked={analytics}
              onChange={(e) => setAnalytics(e.target.checked)}
              className="accent-[#111315]"
            />
          </label>
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={saving}
          onClick={() => saveConsent(true, true)}
          className="px-3.5 py-2 bg-[#111315] text-[#f6f4ef] text-xs font-medium hover:bg-[#b94e24] transition-colors cursor-pointer"
        >
          Accept all
        </button>
        <button
          type="button"
          disabled={saving}
          onClick={() => saveConsent(false, false)}
          className="px-3.5 py-2 border border-[#e2ded5] bg-[#f6f4ef] text-[#111315] text-xs font-medium hover:border-[#111315] transition-colors cursor-pointer"
        >
          Essential only
        </button>
        {customizeOpen ? (
          <button
            type="button"
            disabled={saving}
            onClick={() => saveConsent(preferences, analytics)}
            className="px-3 py-2 text-xs font-mono-code underline text-[#111315] cursor-pointer"
          >
            Save choices
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setCustomizeOpen(true)}
            className="inline-flex items-center gap-1 px-2.5 py-2 text-xs text-[#585c63] hover:text-[#111315] cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Customize
          </button>
        )}
      </div>
    </div>
  );
}
