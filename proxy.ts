import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname.startsWith("/api/admin/") && !pathname.startsWith("/api/admin/login") && !pathname.startsWith("/api/admin/logout")) {
    const adminCookie = request.cookies.get("vl_admin")?.value;
    if (!adminCookie) {
      return NextResponse.json({ error: "Admin authentication required." }, { status: 401 });
    }
  }

  const response = NextResponse.next();
  if (pathname.startsWith("/api/") || pathname.startsWith("/admin")) {
    response.headers.set("Cache-Control", "no-store, no-cache, must-revalidate, private");
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
  }
  return response;
}

export const config = {
  matcher: ["/api/:path*", "/admin/:path*"],
};
