import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { DEFAULT_RULE_SET, runLedgerAudit, type ContractRuleSet } from "@/lib/audit-engine";
import { getPlanRowLimit } from "@/lib/plans";
import { saveAuditForUser } from "@/lib/storage";

const ruleSchema = z.object({
  name: z.string().trim().min(1).max(120),
  maxUnitRates: z.record(z.string(), z.number().nonnegative()),
  allowedFeeCodes: z.array(z.string().trim().max(40)).max(50),
  blockedFeeCodes: z.array(z.string().trim().max(40)).max(50),
  maxFeeBps: z.number().int().min(0).max(10000),
  toleranceCents: z.number().int().min(0).max(10000),
});

const runAuditSchema = z.object({
  title: z.string().trim().max(120).optional(),
  input: z.string().min(1, "Ledger input is required.").max(2_000_000),
  saveToVault: z.boolean().optional(),
  ruleSet: ruleSchema.optional(),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = runAuditSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid audit request." },
        { status: 400 }
      );
    }

    const user = await getSessionUser();
    const rowLimit = getPlanRowLimit(user?.plan ?? "free");
    const ruleSet: ContractRuleSet = parsed.data.ruleSet ?? DEFAULT_RULE_SET;

    const result = runLedgerAudit(parsed.data.input, ruleSet, rowLimit);

    let savedId: string | null = null;
    if (parsed.data.saveToVault) {
      if (!user) {
        return NextResponse.json(
          { error: "Sign in to save encrypted audit reports to your vault." },
          { status: 401 }
        );
      }
      const saved = await saveAuditForUser(
        user.id,
        parsed.data.title || `${ruleSet.name} Audit`,
        result
      );
      savedId = saved.id;
    }

    return NextResponse.json({
      result,
      savedId,
      plan: user?.plan ?? "free",
      rowLimit: rowLimit === Number.MAX_SAFE_INTEGER ? null : rowLimit,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to run audit.";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
