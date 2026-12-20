import { NextResponse } from "next/server";
import { z } from "zod";
import {
  createUserSessionToken,
  isProdCookie,
  sanitizeUser,
  USER_COOKIE_NAME,
} from "@/lib/auth";
import { verifyPassword } from "@/lib/crypto";
import { consumeRateLimit } from "@/lib/rate-limit";
import { getUserByEmail, logSecurityEvent } from "@/lib/storage";

const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1).max(128),
});

function getClientIp(request: Request): string {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown"
  );
}

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const body = await request.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Valid email and password are required." },
        { status: 400 }
      );
    }

    const rateKey = `${ip}:${parsed.data.email.toLowerCase()}`;
    const rate = await consumeRateLimit("login", rateKey, 8, 15 * 60 * 1000);
    if (!rate.allowed) {
      await logSecurityEvent(
        "LOGIN_RATE_LIMITED",
        parsed.data.email.toLowerCase(),
        `IP ${ip} exceeded login attempts`
      );
      return NextResponse.json(
        { error: "Too many sign-in attempts. Wait 15 minutes and retry." },
        { status: 429 }
      );
    }

    const user = await getUserByEmail(parsed.data.email);
    if (!user || !verifyPassword(parsed.data.password, user.passwordHash)) {
      await logSecurityEvent(
        "LOGIN_FAILED",
        parsed.data.email.toLowerCase(),
        `Failed login from ${ip}`
      );
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    const token = createUserSessionToken(user);
    const res = NextResponse.json({ user: sanitizeUser(user) });
    res.cookies.set(USER_COOKIE_NAME, token, {
      httpOnly: true,
      secure: isProdCookie(),
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return res;
  } catch {
    return NextResponse.json({ error: "Sign-in failed." }, { status: 500 });
  }
}
