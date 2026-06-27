import { NextRequest, NextResponse } from "next/server";
import { verifyToken } from "@/lib/auth";

const PUBLIC_PATHS = ["/login", "/api/auth/login", "/dev", "/api/dev/"];

const ROLE_PATHS: Record<string, string[]> = {
  ADMIN: ["/admin"],
  WAITER: ["/waiter"],
  COOK: ["/kitchen"],
  CASHIER: ["/cashier"],
};

export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Public paths — ruxsat
  if (PUBLIC_PATHS.some((p) => pathname.startsWith(p))) {
    return NextResponse.next();
  }

  // API paths — token tekshir
  if (pathname.startsWith("/api/")) {
    return NextResponse.next();
  }

  // Root redirect
  if (pathname === "/") {
    return NextResponse.next();
  }

  // Token tekshirish
  const token = req.cookies.get("token")?.value;

  if (!token) {
    return NextResponse.redirect(new URL("/login", req.url));
  }

  const payload = verifyToken(token);
  if (!payload) {
    const res = NextResponse.redirect(new URL("/login", req.url));
    res.cookies.delete("token");
    return res;
  }

  // Role-based access
  for (const [role, paths] of Object.entries(ROLE_PATHS)) {
    if (paths.some((p) => pathname.startsWith(p))) {
      if (payload.role !== role && payload.role !== "ADMIN") {
        return NextResponse.redirect(new URL("/login", req.url));
      }
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|_next).*)"],
};
