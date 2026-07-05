import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const COOKIE_NAME = "omaritalica_session";

/**
 * Il middleware fa solo un controllo veloce di presenza del cookie (gira su
 * Edge, dove non c'è il modulo crypto di Node). La verifica crittografica
 * vera della sessione avviene sempre lato server in ogni pagina e API route
 * tramite getSession().
 */
export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const hasCookie = !!request.cookies.get(COOKIE_NAME)?.value;

  if (pathname.startsWith("/teacher") && !hasCookie) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  if (pathname.startsWith("/admin") && !pathname.startsWith("/admin/login") && !hasCookie) {
    return NextResponse.redirect(new URL("/admin/login", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/teacher/:path*", "/admin/:path*"],
};
