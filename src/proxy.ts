import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { isRequestAdminAuthenticated } from "@/lib/auth";

export function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl;

  // 1. Allow auth API routes
  if (pathname.startsWith("/api/admin/auth")) {
    return NextResponse.next();
  }

  // 2. Check if request is authenticated
  const isAuthenticated = isRequestAdminAuthenticated(req);

  // 3. Admin Login Page handling
  if (pathname === "/admin/login") {
    if (isAuthenticated) {
      const url = req.nextUrl.clone();
      url.pathname = "/admin";
      url.search = "";
      return NextResponse.redirect(url);
    }
    return NextResponse.next();
  }

  // 4. Protect all API admin routes
  if (pathname.startsWith("/api/admin")) {
    if (!isAuthenticated) {
      return NextResponse.json(
        { error: "Unauthorized", message: "Admin authentication required." },
        { status: 401 }
      );
    }
    return NextResponse.next();
  }

  // 5. Protect all /admin routes
  if (pathname.startsWith("/admin")) {
    if (!isAuthenticated) {
      const url = req.nextUrl.clone();
      url.pathname = "/admin/login";
      if (pathname !== "/admin") {
        url.searchParams.set("next", pathname + search);
      }
      return NextResponse.redirect(url);
    }
    return NextResponse.next();
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/api/admin/:path*"],
};
