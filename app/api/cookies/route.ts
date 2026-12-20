import { NextResponse } from "next/server";
import { z } from "zod";
import { CONSENT_COOKIE_NAME, isProdCookie } from "@/lib/auth";

const consentSchema = z.object({
  necessary: z.literal(true),
  preferences: z.boolean(),
  analytics: z.boolean(),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = consentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid cookie consent payload." }, { status: 400 });
    }

    const payload = JSON.stringify({
      ...parsed.data,
      updatedAt: new Date().toISOString(),
    });

    const res = NextResponse.json({ ok: true, consent: parsed.data });
    res.cookies.set(CONSENT_COOKIE_NAME, payload, {
      httpOnly: false,
      secure: isProdCookie(),
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 180,
    });
    return res;
  } catch {
    return NextResponse.json({ error: "Unable to save cookie preferences." }, { status: 400 });
  }
}
