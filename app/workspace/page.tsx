import Link from "next/link";
import { Lock, ShieldCheck } from "lucide-react";
import { getSessionUser } from "@/lib/auth";
import { listAuditsForUser, listRulesForUser } from "@/lib/storage";
import { AuditWorkbench } from "@/components/AuditWorkbench";

export const dynamic = "force-dynamic";

export default async function WorkspacePage() {
  const user = await getSessionUser();
  const [savedAudits, savedRules] = user
    ? await Promise.all([listAuditsForUser(user.id), listRulesForUser(user.id)])
    : [[], []];

  return (
    <div className="py-12 lg:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#e2ded5] pb-6">
          <div>
            <span className="font-mono-code text-xs uppercase tracking-widest text-[#b94e24]">
              Reconciliation Workspace
            </span>
            <h1 className="mt-1 text-3xl font-semibold tracking-tight text-[#111315]">
              {user ? `${user.company} · Audit Vault` : "Interactive Audit Preview"}
            </h1>
          </div>

          {user ? (
            <div className="inline-flex items-center gap-2 border border-[#147254]/40 bg-[#147254]/10 px-4 py-2 text-xs font-mono-code text-[#147254]">
              <ShieldCheck className="w-4 h-4" />
              Signed in as {user.email} · Plan: {user.plan.toUpperCase()}
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1.5 text-xs text-[#585c63]">
                <Lock className="w-3.5 h-3.5 text-[#b94e24]" />
                Guest preview (150 rows max, unsaved)
              </span>
              <Link
                href="/login"
                className="px-3.5 py-2 border border-[#111315] bg-white text-xs font-medium text-[#111315]"
              >
                Sign in to save
              </Link>
            </div>
          )}
        </div>

        <AuditWorkbench
          authenticated={Boolean(user)}
          initialSavedAudits={savedAudits.map((a) => ({
            id: a.id,
            title: a.title,
            createdAt: a.createdAt,
            result: a.result,
          }))}
          initialSavedRules={savedRules.map((r) => ({
            id: r.id,
            createdAt: r.createdAt,
            rule: r.rule,
          }))}
        />
      </div>
    </div>
  );
}
