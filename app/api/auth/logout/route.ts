import { NextResponse } from "next/server";
import { getSessionUser, isProdCookie, USER_COOKIE_NAME } from "@/lib/auth";
import { updateUser } from "@/lib/storage";

export async function POST() {
  const user = await getSessionUser();
  if (user) {
    await updateUser({
      ...user,
      sessionVersion: user.sessionVersion + 1,
    });
  }
  const res = NextResponse.json({ ok: true });
  res.cookies.set(USER_COOKIE_NAME, "", {
    httpOnly: true,
    secure: isProdCookie(),
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return res;
}
