// proxy.ts (antes middleware.ts, renombrado en Next.js 16)
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function proxy(request: NextRequest) {
  const userRol = request.cookies.get('userRol')?.value;
  const { pathname } = request.nextUrl;

  // 1. SOLO protegemos la ruta /admin. 
  // Si no hay rol y quiere entrar a /admin, al login.
  if (pathname.startsWith('/admin')) {
    if (!userRol) {
      return NextResponse.redirect(new URL('/login', request.url));
    }
  }

  // 2. Si ya estÃ¡ logueado y trata de ir al login, lo mandamos al panel.
  // Pero dejamos que vea la raÃ­z (/) libremente.
  if (pathname === '/login') {
    if (userRol) {
      return NextResponse.redirect(new URL('/admin', request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/admin/:path*', '/login'], // Quitamos '/' del matcher para evitar rebotes
};