import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { deleteRuleForUser } from "@/lib/storage";

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
  const { id } = await context.params;
  const deleted = await deleteRuleForUser(user.id, id);
  if (!deleted) {
    return NextResponse.json({ error: "Rule not found." }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
