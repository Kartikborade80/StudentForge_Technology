import { NextRequest, NextResponse } from "next/server";

function applySecurityHeaders(response: NextResponse, isAdminPortal: boolean) {
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  if (isAdminPortal) {
    response.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
    response.headers.set("Cache-Control", "no-store");
  }
  return response;
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const host = (request.headers.get("host") || "").toLowerCase();
  const configuredMode = (process.env.PORTAL_MODE || "").toLowerCase();

  const isAdminHost =
    configuredMode === "admin" ||
    host.startsWith("studentforge-admin") ||
    host.startsWith("admin.");

  const isPublicOnlyHost =
    configuredMode === "public" ||
    (configuredMode !== "all" && host.includes("studentforge-technology"));

  // Strict isolation: completely block /admin routes on the public website
  if (isPublicOnlyHost && pathname.startsWith("/admin")) {
    const res = NextResponse.rewrite(new URL("/_not-found-route", request.url), {
      status: 404,
    });
    res.headers.set("X-Robots-Tag", "noindex, nofollow");
    return applySecurityHeaders(res, false);
  }

  // Strict isolation: keep the standalone Administration Portal scoped to /admin and /admin/login
  if (isAdminHost) {
    if (pathname === "/") {
      const res = NextResponse.redirect(new URL("/admin", request.url));
      return applySecurityHeaders(res, true);
    }
    const allowedOnAdminHost =
      pathname.startsWith("/admin") ||
      pathname.startsWith("/_next") ||
      pathname.startsWith("/images") ||
      pathname === "/favicon.ico" ||
      pathname === "/robots.txt";

    if (!allowedOnAdminHost) {
      const res = NextResponse.redirect(new URL("/admin/login", request.url));
      return applySecurityHeaders(res, true);
    }
    const res = NextResponse.next();
    return applySecurityHeaders(res, true);
  }

  const res = NextResponse.next();
  return applySecurityHeaders(res, pathname.startsWith("/admin"));
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
