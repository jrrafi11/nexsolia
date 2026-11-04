import { NextRequest, NextResponse } from "next/server";
import { clearAdminSessionCookie } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const res = NextResponse.json({
    success: true,
    message: "Logged out successfully.",
  });
  return clearAdminSessionCookie(res);
}

export async function GET(req: NextRequest) {
  const url = req.nextUrl.clone();
  url.pathname = "/admin/login";
  const res = NextResponse.redirect(url);
  return clearAdminSessionCookie(res);
}

