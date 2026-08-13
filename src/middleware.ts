import { NextResponse, type NextRequest } from "next/server";

/**
 * Edge-level routing guard ONLY. It checks for the presence of a session
 * cookie to avoid rendering app shells for anonymous visitors.
 *
 * IMPORTANT: this is not the security boundary. Every route handler and server
 * component re-validates the session against the database (spec §75, §98).
 */
const COOKIE = "fundbox_session";

const PUBLIC_PATHS = ["/login", "/offline", "/manifest.webmanifest", "/sw.js"];

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const hasCookie = Boolean(request.cookies.get(COOKIE)?.value);

  if (PUBLIC_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`))) {
    if (pathname === "/login" && hasCookie) {
      return NextResponse.redirect(new URL("/assets", request.url));
    }
    return NextResponse.next();
  }

  if (!hasCookie) {
    const url = new URL("/login", request.url);
    if (pathname !== "/") url.searchParams.set("redirect", pathname);
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|icons|favicon.ico).*)"],
};
