import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { listRulesForUser, saveRuleForUser } from "@/lib/storage";

const rulePayloadSchema = z.object({
  name: z.string().trim().min(2).max(120),
  maxUnitRates: z.record(z.string(), z.number().nonnegative()),
  allowedFeeCodes: z.array(z.string().trim().max(40)).max(50),
  blockedFeeCodes: z.array(z.string().trim().max(40)).max(50),
  maxFeeBps: z.number().int().min(0).max(10000),
  toleranceCents: z.number().int().min(0).max(10000),
});

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
  const rules = await listRulesForUser(user.id);
  return NextResponse.json({ rules });
}

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
  try {
    const body = await request.json();
    const parsed = rulePayloadSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid contract rule." },
        { status: 400 }
      );
    }
    const saved = await saveRuleForUser(user.id, parsed.data);
    return NextResponse.json({ rule: saved }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to save rule." }, { status: 400 });
  }
}
