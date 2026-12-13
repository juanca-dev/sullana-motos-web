// proxy.ts (antes middleware.ts, renombrado en Next.js 16)
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

function isJwtUnexpired(token: string | undefined): boolean {
  if (!token) return false;
  const parts = token.split(".");
  if (parts.length !== 3) return false;
  try {
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const payload = JSON.parse(atob(base64)) as { exp?: number };
    if (typeof payload.exp !== "number") return false;
    return payload.exp * 1000 > Date.now();
  } catch {
    return false;
  }
}

export function proxy(request: NextRequest) {
  const rawToken = request.cookies.get("authToken")?.value;
  const token = rawToken ? decodeURIComponent(rawToken) : undefined;
  const hasValidSession = isJwtUnexpired(token);
  const { pathname } = request.nextUrl;

  // 1. Proteger /admin: si no hay JWT vigente, redirigir a /login
  if (pathname.startsWith("/admin")) {
    if (!hasValidSession) {
      const res = NextResponse.redirect(new URL("/login", request.url));
      res.cookies.delete("authToken");
      res.cookies.delete("userRol");
      return res;
    }
  }

  // 2. Si ya hay sesión vigente y entra a /login, enviarlo al panel
  if (pathname === "/login" && hasValidSession) {
    return NextResponse.redirect(new URL("/admin", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/login"],
};
