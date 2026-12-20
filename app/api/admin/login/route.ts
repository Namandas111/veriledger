import { NextResponse } from "next/server";
import { z } from "zod";
import {
  ADMIN_COOKIE_NAME,
  createAdminSessionToken,
  isProdCookie,
  verifyAdminCredentials,
} from "@/lib/auth";
import { consumeRateLimit } from "@/lib/rate-limit";
import { logSecurityEvent } from "@/lib/storage";

const adminLoginSchema = z.object({
  email: z.string().trim().email(),
  passcode: z.string().min(6).max(128),
});

export async function POST(request: Request) {
  try {
    const ip =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    const rate = await consumeRateLimit("admin_login", ip, 5, 15 * 60 * 1000);
    if (!rate.allowed) {
      await logSecurityEvent(
        "ADMIN_LOCKOUT",
        ip,
        "Admin login locked due to repeated failed attempts"
      );
      return NextResponse.json(
        { error: "Admin panel temporarily locked after failed attempts. Retry in 15 minutes." },
        { status: 429 }
      );
    }

    const body = await request.json();
    const parsed = adminLoginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Admin email and passcode are required." },
        { status: 400 }
      );
    }

    if (!verifyAdminCredentials(parsed.data.email, parsed.data.passcode)) {
      await logSecurityEvent(
        "ADMIN_LOGIN_FAILED",
        parsed.data.email.toLowerCase(),
        `Rejected admin login attempt from ${ip}`
      );
      return NextResponse.json(
        { error: "Invalid admin credentials." },
        { status: 401 }
      );
    }

    await logSecurityEvent(
      "ADMIN_LOGIN_SUCCESS",
      parsed.data.email.toLowerCase(),
      `Authenticated admin session from ${ip}`
    );

    const token = createAdminSessionToken(parsed.data.email);
    const res = NextResponse.json({ ok: true });
    res.cookies.set(ADMIN_COOKIE_NAME, token, {
      httpOnly: true,
      secure: isProdCookie(),
      sameSite: "strict",
      path: "/",
      maxAge: 60 * 60 * 2,
    });
    return res;
  } catch {
    return NextResponse.json({ error: "Admin sign-in failed." }, { status: 500 });
  }
}
