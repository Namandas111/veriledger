"use client";

import { useState } from "react";
import { Send } from "lucide-react";

export function InquiryForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [monthlyVolume, setMonthlyVolume] = useState("1,000 - 10,000 invoices/mo");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, company, monthlyVolume, message }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to send inquiry.");
        return;
      }
      setDone(true);
      setName("");
      setEmail("");
      setCompany("");
      setMessage("");
    } catch {
      setError("Network error while sending inquiry.");
    } finally {
      setSubmitting(false);
    }
  }

  if (done) {
    return (
      <div className="border border-[#147254] bg-[#147254]/10 p-6 space-y-2">
        <p className="font-semibold text-[#147254]">Onboarding request encrypted & saved.</p>
        <p className="text-sm text-[#585c63]">
          Your details are stored privately in our vault for review by the VeriLedger administrator.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="border border-[#e2ded5] bg-white p-6 space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block font-mono-code text-[11px] uppercase text-[#585c63] mb-1">
            Full Name
          </label>
          <input
            required
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full border border-[#e2ded5] bg-[#f6f4ef] px-3 py-2 text-sm"
            placeholder="Operations Lead"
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
            className="w-full border border-[#e2ded5] bg-[#f6f4ef] px-3 py-2 text-sm"
            placeholder="finance@company.com"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block font-mono-code text-[11px] uppercase text-[#585c63] mb-1">
            Company
          </label>
          <input
            required
            type="text"
            value={company}
            onChange={(e) => setCompany(e.target.value)}
            className="w-full border border-[#e2ded5] bg-[#f6f4ef] px-3 py-2 text-sm"
            placeholder="Company LLC"
          />
        </div>
        <div>
          <label className="block font-mono-code text-[11px] uppercase text-[#585c63] mb-1">
            Monthly Audit Volume
          </label>
          <select
            value={monthlyVolume}
            onChange={(e) => setMonthlyVolume(e.target.value)}
            className="w-full border border-[#e2ded5] bg-[#f6f4ef] px-3 py-2 text-sm"
          >
            <option>Under 1,000 rows/mo</option>
            <option>1,000 - 10,000 invoices/mo</option>
            <option>10,000 - 100,000 rows/mo</option>
            <option>100,000+ rows/mo (Multi-entity)</option>
          </select>
        </div>
      </div>

      <div>
        <label className="block font-mono-code text-[11px] uppercase text-[#585c63] mb-1">
          Workflow & Contract Requirements
        </label>
        <textarea
          required
          rows={3}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          className="w-full border border-[#e2ded5] bg-[#f6f4ef] px-3 py-2 text-sm"
          placeholder="Describe your carrier invoices, supplier rate cards, or gateway payouts..."
        />
      </div>

      {error && (
        <p className="text-xs text-[#b94e24] font-medium">{error}</p>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#111315] text-[#f6f4ef] text-sm font-medium hover:bg-[#b94e24] transition-colors cursor-pointer disabled:opacity-60"
      >
        <Send className="w-3.5 h-3.5" />
        {submitting ? "Encrypting & sending..." : "Request Custom Onboarding"}
      </button>
    </form>
  );
}
