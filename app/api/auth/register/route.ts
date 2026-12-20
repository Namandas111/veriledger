import { NextResponse } from "next/server";
import { z } from "zod";
import {
  createUserSessionToken,
  isProdCookie,
  sanitizeUser,
  USER_COOKIE_NAME,
} from "@/lib/auth";
import { hashPassword } from "@/lib/crypto";
import { consumeRateLimit } from "@/lib/rate-limit";
import { createUser, logSecurityEvent } from "@/lib/storage";

const registerSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters.").max(80),
  company: z.string().trim().min(2, "Company must be at least 2 characters.").max(100),
  email: z.string().trim().email("Enter a valid work email.").max(120),
  password: z
    .string()
    .min(10, "Password must be at least 10 characters.")
    .max(128),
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
    const rate = await consumeRateLimit("register", ip, 10, 15 * 60 * 1000);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: "Too many registration attempts. Please try again later." },
        { status: 429 }
      );
    }

    const body = await request.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid registration fields." },
        { status: 400 }
      );
    }

    const passwordHash = hashPassword(parsed.data.password);
    const user = await createUser({
      email: parsed.data.email,
      name: parsed.data.name,
      company: parsed.data.company,
      passwordHash,
    });

    await logSecurityEvent(
      "USER_REGISTERED",
      user.email,
      `Account created for ${user.company}`
    );

    const token = createUserSessionToken(user);
    const res = NextResponse.json({ user: sanitizeUser(user) }, { status: 201 });
    res.cookies.set(USER_COOKIE_NAME, token, {
      httpOnly: true,
      secure: isProdCookie(),
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return res;
  } catch (err) {
    if (err instanceof Error && err.message === "EMAIL_EXISTS") {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 }
      );
    }
    return NextResponse.json(
      { error: "Unable to create account." },
      { status: 500 }
    );
  }
}
