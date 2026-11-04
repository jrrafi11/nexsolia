import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { UserRole } from "./users";

export const ADMIN_COOKIE_NAME = "nexsolia_admin_session";

export interface RolePermissions {
  canManageUsers: boolean;
  canViewProducts: boolean;
  canManageProducts: boolean;
  canDeleteProducts: boolean;
  canViewOrders: boolean;
  canManageOrders: boolean;
  canDeleteOrders: boolean;
  canViewAnalytics: boolean;
}

export const ROLE_PERMISSIONS: Record<UserRole, RolePermissions> = {
  super_admin: {
    canManageUsers: true,
    canViewProducts: true,
    canManageProducts: true,
    canDeleteProducts: true,
    canViewOrders: true,
    canManageOrders: true,
    canDeleteOrders: true,
    canViewAnalytics: true,
  },
  admin: {
    canManageUsers: false,
    canViewProducts: true,
    canManageProducts: true,
    canDeleteProducts: true,
    canViewOrders: true,
    canManageOrders: true,
    canDeleteOrders: false,
    canViewAnalytics: true,
  },
  product_manager: {
    canManageUsers: false,
    canViewProducts: true,
    canManageProducts: true,
    canDeleteProducts: true,
    canViewOrders: false,
    canManageOrders: false,
    canDeleteOrders: false,
    canViewAnalytics: true,
  },
  order_manager: {
    canManageUsers: false,
    canViewProducts: false,
    canManageProducts: false,
    canDeleteProducts: false,
    canViewOrders: true,
    canManageOrders: true,
    canDeleteOrders: false,
    canViewAnalytics: true,
  },
  viewer: {
    canManageUsers: false,
    canViewProducts: true,
    canManageProducts: false,
    canDeleteProducts: false,
    canViewOrders: true,
    canManageOrders: false,
    canDeleteOrders: false,
    canViewAnalytics: true,
  },
};

export const ROLE_LABELS: Record<
  UserRole,
  { label: string; description: string; badgeColor: string; pillColor: string }
> = {
  super_admin: {
    label: "Super Admin",
    description: "Complete system access including user management, products, orders, and system settings.",
    badgeColor: "bg-purple-500/20 text-purple-300 border-purple-500/30",
    pillColor: "bg-purple-500",
  },
  admin: {
    label: "Admin",
    description: "Full management of products and customer orders.",
    badgeColor: "bg-[#02A5F2]/20 text-[#02A5F2] border-[#02A5F2]/30",
    pillColor: "bg-[#02A5F2]",
  },
  product_manager: {
    label: "Product Manager",
    description: "Access to create, update, and manage products and inventory.",
    badgeColor: "bg-emerald-500/20 text-emerald-300 border-emerald-500/30",
    pillColor: "bg-emerald-500",
  },
  order_manager: {
    label: "Order Manager",
    description: "Access to view orders, update fulfillment statuses, and manage deliveries.",
    badgeColor: "bg-amber-500/20 text-amber-300 border-amber-500/30",
    pillColor: "bg-amber-500",
  },
  viewer: {
    label: "Viewer (Read Only)",
    description: "Read-only access to view dashboard metrics, products, and orders.",
    badgeColor: "bg-slate-500/20 text-slate-300 border-slate-500/30",
    pillColor: "bg-slate-500",
  },
};

export interface AdminSessionUser {
  userId: number;
  email: string;
  name: string;
  role: UserRole;
}

function getSecretKey(): string {
  return (
    process.env.ADMIN_SESSION_SECRET ||
    "nexsolia_super_secure_session_secret_2026_production_key"
  );
}

export function getAdminPassword(): string {
  return process.env.ADMIN_PASSWORD || "Nexsolia@Admin2026!";
}

/**
 * Constant-time comparison to prevent timing attacks
 */
export function verifyAdminPassword(inputPassword: string): boolean {
  if (!inputPassword) return false;
  const expectedPassword = getAdminPassword();

  const inputBuffer = Buffer.from(inputPassword);
  const expectedBuffer = Buffer.from(expectedPassword);

  if (inputBuffer.length !== expectedBuffer.length) {
    return false;
  }

  return crypto.timingSafeEqual(inputBuffer, expectedBuffer);
}

/**
 * Creates a signed HMAC-SHA256 session token with user payload
 */
export function createAdminSessionToken(
  user?: Partial<AdminSessionUser> | boolean,
  rememberMe: boolean = true
): string {
  // Support overload createAdminSessionToken(rememberMe)
  let userPayload: AdminSessionUser = {
    userId: 1,
    email: "admin@nexsolia.com",
    name: "Super Admin",
    role: "super_admin",
  };
  let isRemember = rememberMe;

  if (typeof user === "boolean") {
    isRemember = user;
  } else if (user && typeof user === "object") {
    userPayload = {
      userId: user.userId || 1,
      email: user.email || "admin@nexsolia.com",
      name: user.name || "Super Admin",
      role: (user.role as UserRole) || "super_admin",
    };
  }

  const expiryDays = isRemember ? 30 : 7;
  const payload = {
    ...userPayload,
    iat: Date.now(),
    exp: Date.now() + expiryDays * 24 * 60 * 60 * 1000,
  };

  const payloadB64 = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const signature = crypto
    .createHmac("sha256", getSecretKey())
    .update(payloadB64)
    .digest("base64url");

  return `${payloadB64}.${signature}`;
}

/**
 * Verifies the token signature and returns the session user
 */
export function getAdminSessionUser(
  token: string | null | undefined
): AdminSessionUser | null {
  if (!token) return null;

  const parts = token.split(".");
  if (parts.length !== 2) return null;

  const [payloadB64, signature] = parts;
  if (!payloadB64 || !signature) return null;

  const expectedSignature = crypto
    .createHmac("sha256", getSecretKey())
    .update(payloadB64)
    .digest("base64url");

  const sigBuffer = Buffer.from(signature);
  const expectedSigBuffer = Buffer.from(expectedSignature);

  if (sigBuffer.length !== expectedSigBuffer.length) {
    return null;
  }

  if (!crypto.timingSafeEqual(sigBuffer, expectedSigBuffer)) {
    return null;
  }

  try {
    const payload = JSON.parse(
      Buffer.from(payloadB64, "base64url").toString("utf-8")
    );
    if (!payload) return null;
    if (typeof payload.exp === "number" && payload.exp < Date.now()) {
      return null; // Expired
    }

    // Role resolution with backwards compatibility
    const validRoles: UserRole[] = [
      "super_admin",
      "admin",
      "product_manager",
      "order_manager",
      "viewer",
    ];

    let role: UserRole = "super_admin";
    if (validRoles.includes(payload.role)) {
      role = payload.role;
    }

    return {
      userId: payload.userId || 1,
      email: payload.email || "admin@nexsolia.com",
      name: payload.name || (role === "super_admin" ? "Super Admin" : "Nexsolia Admin"),
      role,
    };
  } catch {
    return null;
  }
}

/**
 * Legacy boolean check for proxy and compatibility
 */
export function verifyAdminSessionToken(
  token: string | null | undefined
): boolean {
  return getAdminSessionUser(token) !== null;
}

/**
 * Extracts and verifies the admin session from an incoming Request
 */
export function getSessionFromRequest(
  req: NextRequest | Request
): AdminSessionUser | null {
  if ("cookies" in req && typeof (req as NextRequest).cookies?.get === "function") {
    const cookie = (req as NextRequest).cookies.get(ADMIN_COOKIE_NAME);
    if (cookie?.value) {
      return getAdminSessionUser(cookie.value);
    }
  }

  const cookieHeader =
    req.headers.get("cookie") || req.headers.get("Cookie") || "";
  const match = cookieHeader.match(
    new RegExp(`(?:^|;\\s*)${ADMIN_COOKIE_NAME}=([^;]+)`)
  );
  if (match && match[1]) {
    return getAdminSessionUser(decodeURIComponent(match[1]));
  }

  return null;
}

/**
 * Checks if incoming request has valid admin credentials
 */
export function isRequestAdminAuthenticated(
  req: NextRequest | Request
): boolean {
  return getSessionFromRequest(req) !== null;
}

/**
 * Check permission helper
 */
export function hasPermission(
  role: UserRole,
  permission: keyof RolePermissions
): boolean {
  const perms = ROLE_PERMISSIONS[role];
  return perms ? perms[permission] === true : false;
}

/**
 * Attaches the authenticated admin session cookie to a NextResponse
 */
export function attachAdminSessionCookie(
  res: NextResponse,
  token: string,
  rememberMe: boolean = true
): NextResponse {
  const maxAge = (rememberMe ? 30 : 7) * 24 * 60 * 60;

  res.cookies.set({
    name: ADMIN_COOKIE_NAME,
    value: token,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge,
  });

  return res;
}

/**
 * Clears the authenticated admin session cookie
 */
export function clearAdminSessionCookie(res: NextResponse): NextResponse {
  res.cookies.set({
    name: ADMIN_COOKIE_NAME,
    value: "",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });

  return res;
}
