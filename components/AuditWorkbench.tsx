"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Play,
  Plus,
  Save,
  Trash2,
  Upload,
} from "lucide-react";
import {
  DEFAULT_RULE_SET,
  SAMPLE_TEST_CSV,
  generateDisputeCsv,
  type AuditResult,
  type ContractRuleSet,
} from "@/lib/audit-engine";
import { AnimatedMoney } from "./MotionPrimitives";

export interface SavedAuditSummary {
  id: string;
  title: string;
  createdAt: string;
  result: AuditResult;
}

export interface SavedRuleSummary {
  id: string;
  createdAt: string;
  rule: ContractRuleSet;
}

export function AuditWorkbench({
  authenticated = false,
  initialSavedAudits = [],
  initialSavedRules = [],
  compact = false,
}: {
  authenticated?: boolean;
  initialSavedAudits?: SavedAuditSummary[];
  initialSavedRules?: SavedRuleSummary[];
  compact?: boolean;
}) {
  const [title, setTitle] = useState("Q4 Carrier & Settlement Audit");
  const [csvInput, setCsvInput] = useState("");
  const [ruleSet, setRuleSet] = useState<ContractRuleSet>(DEFAULT_RULE_SET);
  const [newSku, setNewSku] = useState("");
  const [newRate, setNewRate] = useState("");
  const [result, setResult] = useState<AuditResult | null>(null);
  const [savedAudits, setSavedAudits] = useState<SavedAuditSummary[]>(initialSavedAudits);
  const [savedRules, setSavedRules] = useState<SavedRuleSummary[]>(initialSavedRules);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setCsvInput(text);
    setTitle(file.name.replace(/\.(csv|json|txt)$/i, ""));
    setError(null);
  }

  async function runAudit(saveToVault: boolean) {
    setError(null);
    setNotice(null);
    if (!csvInput.trim()) {
      setError("Paste or upload your CSV/JSON ledger data first (or click Load Sample Test Fixture).");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/audits/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          input: csvInput,
          saveToVault,
          ruleSet,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Audit failed.");
        return;
      }
      setResult(data.result);
      if (saveToVault && data.savedId) {
        setNotice("Audit report encrypted and stored in your private vault.");
        const listRes = await fetch("/api/audits");
        if (listRes.ok) {
          const listData = await listRes.json();
          setSavedAudits(listData.audits || []);
        }
      }
    } catch {
      setError("Network error while executing audit.");
    } finally {
      setLoading(false);
    }
  }

  async function saveCurrentRule() {
    if (!authenticated) return;
    setError(null);
    const res = await fetch("/api/rules", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(ruleSet),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Could not save rule.");
      return;
    }
    setSavedRules((prev) => [data.rule, ...prev]);
    setNotice(`Saved contract rule "${ruleSet.name}" to encrypted vault.`);
  }

  async function removeSavedAudit(id: string) {
    const res = await fetch(`/api/audits/${id}`, { method: "DELETE" });
    if (res.ok) {
      setSavedAudits((prev) => prev.filter((a) => a.id !== id));
    }
  }

  async function removeSavedRule(id: string) {
    const res = await fetch(`/api/rules/${id}`, { method: "DELETE" });
    if (res.ok) {
      setSavedRules((prev) => prev.filter((r) => r.id !== id));
    }
  }

  function downloadDisputes() {
    if (!result) return;
    const csv = generateDisputeCsv(result);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-disputes.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function addContractRate() {
    const sku = newSku.trim().toUpperCase();
    const rate = Number(newRate);
    if (!sku || !Number.isFinite(rate) || rate < 0) return;
    setRuleSet((prev) => ({
      ...prev,
      maxUnitRates: { ...prev.maxUnitRates, [sku]: rate },
    }));
    setNewSku("");
    setNewRate("");
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Input & Upload */}
        <div className="lg:col-span-7 border border-[#e2ded5] bg-white p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="font-mono-code text-[11px] uppercase tracking-wider text-[#b94e24]">
                Step 01 · Ledger Input
              </span>
              <h3 className="text-lg font-semibold text-[#111315]">
                Upload or Paste Invoice / Settlement CSV
              </h3>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setCsvInput(SAMPLE_TEST_CSV);
                  setError(null);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#e2ded5] bg-[#f6f4ef] text-xs font-mono-code text-[#111315] hover:border-[#111315] transition-colors cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-[#b94e24]" />
                Load Sample Test Fixture
              </button>

              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#111315] bg-[#111315] text-[#f6f4ef] text-xs font-mono-code hover:bg-[#b94e24] hover:border-[#b94e24] transition-colors cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                Upload CSV/JSON
                <input
                  type="file"
                  accept=".csv,.json,.txt"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          {!compact && (
            <div>
              <label className="block text-xs font-mono-code uppercase text-[#585c63] mb-1">
                Audit Title
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full border border-[#e2ded5] bg-[#f6f4ef] px-3 py-2 text-sm text-[#111315] focus:outline-none focus:border-[#111315]"
                placeholder="e.g., November Freight & Stripe Settlement"
              />
            </div>
          )}

          <textarea
            value={csvInput}
            onChange={(e) => setCsvInput(e.target.value)}
            rows={compact ? 7 : 10}
            placeholder="Paste CSV rows (invoice_id,vendor,service_code,quantity,unit_price,fee_code,fee_amount,tax_amount,billed_total...) or a JSON array"
            className="w-full border border-[#e2ded5] bg-[#f6f4ef] p-3 font-mono-code text-xs text-[#111315] focus:outline-none focus:border-[#111315]"
          />

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <p className="text-[11px] font-mono-code text-[#585c63]">
              Sample fixture is explicitly marked for parser testing. Upload your real ledger for live audits.
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={loading}
                onClick={() => runAudit(false)}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#111315] text-[#f6f4ef] text-xs font-medium hover:bg-[#b94e24] transition-colors cursor-pointer disabled:opacity-50"
              >
                <Play className="w-3.5 h-3.5" />
                {loading ? "Auditing..." : "Run Audit"}
              </button>

              {authenticated ? (
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => runAudit(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 border border-[#147254] bg-[#147254] text-white text-xs font-medium hover:opacity-90 transition-opacity cursor-pointer disabled:opacity-50"
                >
                  <Save className="w-3.5 h-3.5" />
                  Run & Save to Vault
                </button>
              ) : (
                <Link
                  href="/signup"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#e2ded5] bg-[#f6f4ef] text-xs text-[#111315] hover:border-[#111315]"
                >
                  Sign up to save reports
                </Link>
              )}
            </div>
          </div>

          {error && (
            <div className="border border-[#b94e24] bg-[#b94e24]/10 px-3 py-2 text-xs text-[#8f3817]">
              {error}
            </div>
          )}
          {notice && (
            <div className="border border-[#147254] bg-[#147254]/10 px-3 py-2 text-xs text-[#147254]">
              {notice}
            </div>
          )}
        </div>

        {/* Right: Contract Rule Configuration */}
        <div className="lg:col-span-5 border border-[#e2ded5] bg-white p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <span className="font-mono-code text-[11px] uppercase tracking-wider text-[#147254]">
                Step 02 · Contract Matrix
              </span>
              <h3 className="text-lg font-semibold text-[#111315]">Rate & Fee Rules</h3>
            </div>
            {authenticated && (
              <button
                type="button"
                onClick={saveCurrentRule}
                className="px-2.5 py-1.5 border border-[#e2ded5] text-xs font-mono-code hover:border-[#111315] cursor-pointer"
              >
                Save Rule
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-mono-code uppercase text-[#585c63] mb-1">
                Max Fee Cap (bps)
              </label>
              <input
                type="number"
                value={ruleSet.maxFeeBps}
                onChange={(e) =>
                  setRuleSet((prev) => ({
                    ...prev,
                    maxFeeBps: Math.max(0, Number(e.target.value) || 0),
                  }))
                }
                className="w-full border border-[#e2ded5] bg-[#f6f4ef] px-2.5 py-1.5 font-mono-code text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-mono-code uppercase text-[#585c63] mb-1">
                Rounding Tol. (¢)
              </label>
              <input
                type="number"
                value={ruleSet.toleranceCents}
                onChange={(e) =>
                  setRuleSet((prev) => ({
                    ...prev,
                    toleranceCents: Math.max(0, Number(e.target.value) || 0),
                  }))
                }
                className="w-full border border-[#e2ded5] bg-[#f6f4ef] px-2.5 py-1.5 font-mono-code text-xs"
              />
            </div>
          </div>

          <div>
            <p className="text-[11px] font-mono-code uppercase text-[#585c63] mb-2">
              Contracted Max Unit Rates (USD)
            </p>
            <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
              {Object.entries(ruleSet.maxUnitRates).map(([code, usd]) => (
                <div
                  key={code}
                  className="flex items-center justify-between border border-[#e2ded5] bg-[#f6f4ef] px-2.5 py-1.5 text-xs font-mono-code"
                >
                  <span>{code}</span>
                  <div className="flex items-center gap-2">
                    <span className="text-[#111315] font-medium">${usd.toFixed(2)}</span>
                    <button
                      type="button"
                      onClick={() => {
                        setRuleSet((prev) => {
                          const copy = { ...prev.maxUnitRates };
                          delete copy[code];
                          return { ...prev, maxUnitRates: copy };
                        });
                      }}
                      className="text-[#585c63] hover:text-[#b94e24] cursor-pointer"
                      aria-label={`Remove ${code}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-2 flex gap-2">
              <input
                type="text"
                value={newSku}
                onChange={(e) => setNewSku(e.target.value)}
                placeholder="SKU / Lane"
                className="flex-1 border border-[#e2ded5] bg-[#f6f4ef] px-2.5 py-1.5 font-mono-code text-xs"
              />
              <input
                type="number"
                step="0.01"
                value={newRate}
                onChange={(e) => setNewRate(e.target.value)}
                placeholder="Max $"
                className="w-24 border border-[#e2ded5] bg-[#f6f4ef] px-2.5 py-1.5 font-mono-code text-xs"
              />
              <button
                type="button"
                onClick={addContractRate}
                className="px-2.5 py-1.5 bg-[#111315] text-[#f6f4ef] text-xs cursor-pointer"
                aria-label="Add rate"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div>
            <p className="text-[11px] font-mono-code uppercase text-[#585c63] mb-1">
              Blocked Surcharge Codes
            </p>
            <input
              type="text"
              value={ruleSet.blockedFeeCodes.join(", ")}
              onChange={(e) =>
                setRuleSet((prev) => ({
                  ...prev,
                  blockedFeeCodes: e.target.value
                    .split(",")
                    .map((s) => s.trim().toUpperCase())
                    .filter(Boolean),
                }))
              }
              className="w-full border border-[#e2ded5] bg-[#f6f4ef] px-2.5 py-1.5 font-mono-code text-xs"
            />
          </div>
        </div>
      </div>

      {/* Audit Output */}
      {result && (
        <div className="border border-[#111315] bg-white p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#e2ded5] pb-4">
            <div>
              <span className="font-mono-code text-[11px] uppercase tracking-wider text-[#b94e24]">
                Verified Audit Output · {result.totalRows} Rows Processed
              </span>
              <h3 className="text-xl font-semibold text-[#111315]">
                Discrepancy & Recovery Summary
              </h3>
            </div>
            <button
              type="button"
              onClick={downloadDisputes}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#111315] text-[#f6f4ef] text-xs font-medium hover:bg-[#147254] transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Export Dispute CSV
            </button>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="border border-[#e2ded5] bg-[#f6f4ef] p-4">
              <span className="block font-mono-code text-[10px] uppercase text-[#585c63]">
                Total Billed Audited
              </span>
              <span className="mt-1 block text-2xl font-semibold text-[#111315]">
                <AnimatedMoney cents={result.totalBilledCents} />
              </span>
            </div>
            <div className="border border-[#b94e24]/40 bg-[#b94e24]/5 p-4">
              <span className="block font-mono-code text-[10px] uppercase text-[#b94e24]">
                Recoverable Leakage
              </span>
              <span className="mt-1 block text-2xl font-semibold text-[#b94e24]">
                <AnimatedMoney cents={result.recoverableCents} />
              </span>
            </div>
            <div className="border border-[#e2ded5] bg-[#f6f4ef] p-4">
              <span className="block font-mono-code text-[10px] uppercase text-[#585c63]">
                Variance Rate
              </span>
              <span className="mt-1 block text-2xl font-semibold text-[#111315]">
                {result.varianceRatePct}%
              </span>
            </div>
            <div className="border border-[#e2ded5] bg-[#f6f4ef] p-4">
              <span className="block font-mono-code text-[10px] uppercase text-[#585c63]">
                Flagged Exceptions
              </span>
              <span className="mt-1 block text-2xl font-semibold text-[#111315]">
                {result.findings.length}
              </span>
            </div>
          </div>

          {result.findings.length === 0 ? (
            <div className="flex items-center gap-2 border border-[#147254]/40 bg-[#147254]/5 p-4 text-sm text-[#147254]">
              <CheckCircle2 className="w-4 h-4" />
              Zero discrepancies detected against your configured contract rules.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#e2ded5] font-mono-code uppercase text-[10px] text-[#585c63]">
                    <th className="py-2 pr-3">Row</th>
                    <th className="py-2 pr-3">Invoice</th>
                    <th className="py-2 pr-3">Vendor</th>
                    <th className="py-2 pr-3">Type</th>
                    <th className="py-2 pr-3">Recoverable</th>
                    <th className="py-2">Audit Finding</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e2ded5]">
                  {result.findings.map((f, idx) => (
                    <tr key={`${f.invoiceId}-${f.type}-${idx}`} className="hover:bg-[#f6f4ef]/60">
                      <td className="py-2.5 pr-3 font-mono-code">#{f.rowIndex}</td>
                      <td className="py-2.5 pr-3 font-mono-code font-medium text-[#111315]">
                        {f.invoiceId}
                      </td>
                      <td className="py-2.5 pr-3">{f.vendor}</td>
                      <td className="py-2.5 pr-3">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-[#b94e24]/10 text-[#b94e24] font-mono-code text-[10px]">
                          <AlertTriangle className="w-3 h-3" />
                          {f.type}
                        </span>
                      </td>
                      <td className="py-2.5 pr-3 font-mono-code font-semibold text-[#b94e24]">
                        ${(f.overchargeCents / 100).toFixed(2)}
                      </td>
                      <td className="py-2.5 text-[#585c63]">{f.reason}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Authenticated Vault History */}
      {authenticated && !compact && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="border border-[#e2ded5] bg-white p-5 space-y-3">
            <h4 className="font-semibold text-sm text-[#111315]">
              Your Encrypted Audit Vault ({savedAudits.length})
            </h4>
            {savedAudits.length === 0 ? (
              <p className="text-xs text-[#585c63]">
                No saved audits yet. Run an audit and click &ldquo;Run &amp; Save to Vault&rdquo;.
              </p>
            ) : (
              <div className="space-y-2">
                {savedAudits.map((a) => (
                  <div
                    key={a.id}
                    className="flex items-center justify-between border border-[#e2ded5] bg-[#f6f4ef] px-3 py-2 text-xs"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setResult(a.result);
                        setTitle(a.title);
                      }}
                      className="text-left cursor-pointer"
                    >
                      <span className="block font-medium text-[#111315]">{a.title}</span>
                      <span className="font-mono-code text-[10px] text-[#585c63]">
                        {a.result.totalRows} rows · ${(a.result.recoverableCents / 100).toFixed(2)} recoverable
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => removeSavedAudit(a.id)}
                      className="text-[#585c63] hover:text-[#b94e24] cursor-pointer"
                      aria-label="Delete saved audit"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="border border-[#e2ded5] bg-white p-5 space-y-3">
            <h4 className="font-semibold text-sm text-[#111315]">
              Saved Contract Rate Rules ({savedRules.length})
            </h4>
            {savedRules.length === 0 ? (
              <p className="text-xs text-[#585c63]">
                No custom rules saved yet. Edit rates above and click &ldquo;Save Rule&rdquo;.
              </p>
            ) : (
              <div className="space-y-2">
                {savedRules.map((r) => (
                  <div
                    key={r.id}
                    className="flex items-center justify-between border border-[#e2ded5] bg-[#f6f4ef] px-3 py-2 text-xs"
                  >
                    <button
                      type="button"
                      onClick={() => setRuleSet(r.rule)}
                      className="text-left cursor-pointer"
                    >
                      <span className="block font-medium text-[#111315]">{r.rule.name}</span>
                      <span className="font-mono-code text-[10px] text-[#585c63]">
                        {Object.keys(r.rule.maxUnitRates).length} SKUs · Max {r.rule.maxFeeBps} bps
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => removeSavedRule(r.id)}
                      className="text-[#585c63] hover:text-[#b94e24] cursor-pointer"
                      aria-label="Delete saved rule"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
