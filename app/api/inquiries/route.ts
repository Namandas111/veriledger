import { NextResponse } from "next/server";
import { z } from "zod";
import { consumeRateLimit } from "@/lib/rate-limit";
import { logSecurityEvent, saveInquiry } from "@/lib/storage";

const inquirySchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email().max(120),
  company: z.string().trim().min(2).max(100),
  monthlyVolume: z.string().trim().min(1).max(60),
  message: z.string().trim().min(10).max(1500),
});

export async function POST(request: Request) {
  try {
    const ip =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    const rate = await consumeRateLimit("inquiry", ip, 5, 15 * 60 * 1000);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: "Too many submissions. Please try again later." },
        { status: 429 }
      );
    }

    const body = await request.json();
    const parsed = inquirySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Please complete all fields." },
        { status: 400 }
      );
    }

    const inquiry = await saveInquiry(parsed.data);
    await logSecurityEvent(
      "INQUIRY_SUBMITTED",
      parsed.data.email.toLowerCase(),
      `Enterprise onboarding inquiry for ${parsed.data.company}`
    );

    return NextResponse.json({ ok: true, id: inquiry.id }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Failed to submit inquiry." },
      { status: 500 }
    );
  }
}
