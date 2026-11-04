import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getSessionFromRequest } from "@/lib/auth";

export function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl;

  // 1. Allow auth API routes
  if (pathname.startsWith("/api/admin/auth")) {
    return NextResponse.next();
  }

  // 2. Check if request has active session
  const session = getSessionFromRequest(req);

  // 3. Admin Login Page handling
  if (pathname === "/admin/login") {
    if (session) {
      const url = req.nextUrl.clone();
      url.pathname = "/admin";
      url.search = "";
      return NextResponse.redirect(url);
    }
    return NextResponse.next();
  }

  // 4. Protect all API admin routes
  if (pathname.startsWith("/api/admin")) {
    if (!session) {
      return NextResponse.json(
        { error: "Unauthorized", message: "Admin authentication required." },
        { status: 401 }
      );
    }

    // Role-based API authorization
    // 4a. User management API: strictly super_admin
    if (pathname.startsWith("/api/admin/users")) {
      if (session.role !== "super_admin") {
        return NextResponse.json(
          {
            error: "Forbidden",
            message: "Access denied. Only Super Admin can manage user accounts.",
          },
          { status: 403 }
        );
      }
    }

    // 4b. Orders API: product_manager cannot view or manage orders
    if (pathname.startsWith("/api/admin/orders")) {
      if (session.role === "product_manager") {
        return NextResponse.json(
          {
            error: "Forbidden",
            message: "Product Managers do not have access to customer orders.",
          },
          { status: 403 }
        );
      }
    }

    // 4c. Products modification API (POST, PUT, DELETE): order_manager and viewer cannot modify
    if (pathname.startsWith("/api/admin/products")) {
      const method = req.method.toUpperCase();
      if (["POST", "PUT", "PATCH", "DELETE"].includes(method)) {
        if (session.role === "order_manager" || session.role === "viewer") {
          return NextResponse.json(
            {
              error: "Forbidden",
              message: "You do not have permission to modify products.",
            },
            { status: 403 }
          );
        }
      }
    }

    return NextResponse.next();
  }

  // 5. Protect all /admin page routes
  if (pathname.startsWith("/admin")) {
    if (!session) {
      const url = req.nextUrl.clone();
      url.pathname = "/admin/login";
      if (pathname !== "/admin") {
        url.searchParams.set("next", pathname + search);
      }
      return NextResponse.redirect(url);
    }

    // Role-based Page Route Access:
    // 5a. /admin/users -> Super Admin only
    if (pathname.startsWith("/admin/users")) {
      if (session.role !== "super_admin") {
        const url = req.nextUrl.clone();
        url.pathname = "/admin";
        url.search = "?unauthorized=users";
        return NextResponse.redirect(url);
      }
    }

    // 5b. /admin/orders -> product_manager blocked
    if (pathname.startsWith("/admin/orders")) {
      if (session.role === "product_manager") {
        const url = req.nextUrl.clone();
        url.pathname = "/admin";
        url.search = "?unauthorized=orders";
        return NextResponse.redirect(url);
      }
    }

    // 5c. /admin/products/new or edit -> order_manager or viewer blocked
    if (pathname.startsWith("/admin/products/new") || pathname.includes("/edit")) {
      if (session.role === "order_manager" || session.role === "viewer") {
        const url = req.nextUrl.clone();
        url.pathname = "/admin";
        url.search = "?unauthorized=products_edit";
        return NextResponse.redirect(url);
      }
    }

    // 5d. /admin/products, /admin/categories, /admin/brands -> order_manager blocked
    if (
      pathname.startsWith("/admin/products") ||
      pathname.startsWith("/admin/categories") ||
      pathname.startsWith("/admin/brands")
    ) {
      if (session.role === "order_manager") {
        const url = req.nextUrl.clone();
        url.pathname = "/admin";
        url.search = "?unauthorized=catalog";
        return NextResponse.redirect(url);
      }
    }

    return NextResponse.next();
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/api/admin/:path*"],
};
