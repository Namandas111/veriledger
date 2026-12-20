"use client";

import { useState } from "react";

export default function CookiesPage() {
  const [preferences, setPreferences] = useState(true);
  const [analytics, setAnalytics] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/cookies", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ necessary: true, preferences, analytics }),
    });
    if (res.ok) {
      setSavedMsg("Cookie preferences updated in vl_cookie_consent.");
    }
  }

  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 py-16 space-y-8">
      <div className="border-b border-[#e2ded5] pb-4">
        <span className="font-mono-code text-xs uppercase text-[#b94e24]">
          Cookie Transparency
        </span>
        <h1 className="mt-1 text-3xl font-semibold text-[#111315]">
          Cookie Policy &amp; Controls
        </h1>
      </div>

      <div className="space-y-4 text-sm text-[#585c63] leading-relaxed">
        <p>VeriLedger sets only the following first-party cookies:</p>
        <div className="border border-[#e2ded5] bg-white overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#f6f4ef] font-mono-code uppercase border-b border-[#e2ded5]">
              <tr>
                <th className="p-3">Cookie</th>
                <th className="p-3">Attributes</th>
                <th className="p-3">Purpose</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e2ded5]">
              <tr>
                <td className="p-3 font-mono-code text-[#111315]">vl_session</td>
                <td className="p-3 font-mono-code">HttpOnly · SameSite=Lax · Secure</td>
                <td className="p-3">HMAC-signed workspace authentication token.</td>
              </tr>
              <tr>
                <td className="p-3 font-mono-code text-[#111315]">vl_admin</td>
                <td className="p-3 font-mono-code">HttpOnly · SameSite=Strict · Secure</td>
                <td className="p-3">Restricted administrator console authorization.</td>
              </tr>
              <tr>
                <td className="p-3 font-mono-code text-[#111315]">vl_cookie_consent</td>
                <td className="p-3 font-mono-code">SameSite=Lax · 180d</td>
                <td className="p-3">Stores your selected cookie preference flags.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <form onSubmit={handleSave} className="border border-[#111315] bg-white p-6 space-y-4">
        <h2 className="font-semibold text-[#111315]">Update Cookie Preferences</h2>
        <div className="space-y-2.5 text-sm">
          <div className="flex items-center justify-between">
            <span>Strictly Necessary Cookies (Auth &amp; Admin Lock)</span>
            <span className="font-mono-code text-xs text-[#147254]">REQUIRED</span>
          </div>
          <label className="flex items-center justify-between cursor-pointer">
            <span>Workspace UI Preferences</span>
            <input
              type="checkbox"
              checked={preferences}
              onChange={(e) => setPreferences(e.target.checked)}
              className="accent-[#111315]"
            />
          </label>
          <label className="flex items-center justify-between cursor-pointer">
            <span>Diagnostic Performance Telemetry</span>
            <input
              type="checkbox"
              checked={analytics}
              onChange={(e) => setAnalytics(e.target.checked)}
              className="accent-[#111315]"
            />
          </label>
        </div>

        {savedMsg && <p className="text-xs text-[#147254] font-medium">{savedMsg}</p>}

        <button
          type="submit"
          className="px-4 py-2 bg-[#111315] text-[#f6f4ef] text-xs font-medium hover:bg-[#b94e24] transition-colors cursor-pointer"
        >
          Save Preferences
        </button>
      </form>
    </div>
  );
}
