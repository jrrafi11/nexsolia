import { NextRequest, NextResponse } from "next/server";
import {
  verifyAdminPassword,
  createAdminSessionToken,
  attachAdminSessionCookie,
} from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const { password, rememberMe } = body;

    if (!password || typeof password !== "string") {
      return NextResponse.json(
        { success: false, error: "Please enter the admin password." },
        { status: 400 }
      );
    }

    const isValid = verifyAdminPassword(password);
    if (!isValid) {
      // Intentionally slight delay to resist brute force
      await new Promise((resolve) => setTimeout(resolve, 500));
      return NextResponse.json(
        { success: false, error: "Incorrect admin password. Access denied." },
        { status: 401 }
      );
    }

    const token = createAdminSessionToken(rememberMe !== false);
    const res = NextResponse.json({
      success: true,
      message: "Admin authentication successful.",
    });

    return attachAdminSessionCookie(res, token, rememberMe !== false);
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: "Server authentication error." },
      { status: 500 }
    );
  }
}
