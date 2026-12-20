import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { listAuditsForUser } from "@/lib/storage";

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const audits = await listAuditsForUser(user.id);
  return NextResponse.json({ audits });
}
