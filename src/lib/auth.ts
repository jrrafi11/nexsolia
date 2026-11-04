import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";

export const ADMIN_COOKIE_NAME = "nexsolia_admin_session";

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
 * Creates a signed HMAC-SHA256 session token
 */
export function createAdminSessionToken(rememberMe: boolean = true): string {
  const expiryDays = rememberMe ? 30 : 7;
  const payload = {
    role: "admin",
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
 * Verifies the token signature and expiration
 */
export function verifyAdminSessionToken(token: string | null | undefined): boolean {
  if (!token) return false;

  const parts = token.split(".");
  if (parts.length !== 2) return false;

  const [payloadB64, signature] = parts;
  if (!payloadB64 || !signature) return false;

  const expectedSignature = crypto
    .createHmac("sha256", getSecretKey())
    .update(payloadB64)
    .digest("base64url");

  const sigBuffer = Buffer.from(signature);
  const expectedSigBuffer = Buffer.from(expectedSignature);

  if (sigBuffer.length !== expectedSigBuffer.length) {
    return false;
  }

  if (!crypto.timingSafeEqual(sigBuffer, expectedSigBuffer)) {
    return false;
  }

  try {
    const payload = JSON.parse(
      Buffer.from(payloadB64, "base64url").toString("utf-8")
    );
    if (!payload || payload.role !== "admin") return false;
    if (typeof payload.exp === "number" && payload.exp < Date.now()) {
      return false; // Expired
    }
    return true;
  } catch {
    return false;
  }
}

/**
 * Checks if incoming request has valid admin credentials
 */
export function isRequestAdminAuthenticated(req: NextRequest | Request): boolean {
  if ("cookies" in req && typeof (req as NextRequest).cookies?.get === "function") {
    const cookie = (req as NextRequest).cookies.get(ADMIN_COOKIE_NAME);
    if (cookie?.value && verifyAdminSessionToken(cookie.value)) {
      return true;
    }
  }

  // Fallback checking standard Cookie header
  const cookieHeader =
    req.headers.get("cookie") || req.headers.get("Cookie") || "";
  const match = cookieHeader.match(
    new RegExp(`(?:^|;\\s*)${ADMIN_COOKIE_NAME}=([^;]+)`)
  );
  if (match && match[1]) {
    return verifyAdminSessionToken(decodeURIComponent(match[1]));
  }

  return false;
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
