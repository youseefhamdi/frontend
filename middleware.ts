import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

/**
 * Stage 2: Unified route guards + locale prefix support.
 *
 * Auth: Checks unified cookie "gida_auth" (set by new auth system).
 * Locale: Redirects /ar/* requests and sets RTL attributes.
 */

const PUBLIC_PATHS = [
  "/login",
  "/login/doctor",
  "/login/patient",
  "/auth",
  "/api",
  "/_next",
  "/favicon",
  "/icon",
];

function isPublic(path: string) {
  return PUBLIC_PATHS.some((p) => path.startsWith(p));
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Locale detection: if path starts with /ar, mark RTL via cookie
  const isArPath = pathname.startsWith("/ar");
  const response = NextResponse.next();
  if (isArPath) {
    response.cookies.set("gida_locale", "ar", { path: "/", sameSite: "lax" });
  } else if (pathname.startsWith("/en")) {
    response.cookies.set("gida_locale", "en", { path: "/", sameSite: "lax" });
  }

  // Skip public paths
  if (isPublic(pathname)) {
    return response;
  }

  // Unified auth guard (supports legacy cookies during transition)
  const unifiedCookie = request.cookies.get("gida_auth")?.value;
  const legacyDoctor = request.cookies.get("gida_auth_doctor")?.value;
  const legacyPatient = request.cookies.get("gida_auth_patient")?.value;
  const isAuthenticated = !!(unifiedCookie || legacyDoctor || legacyPatient);

  if (!isAuthenticated && (pathname.startsWith("/dashboard") || pathname.startsWith("/portal"))) {
    const loginUrl = new URL("/login", request.url);
    return NextResponse.redirect(loginUrl);
  }

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\.).*)"],
};
