import { NextRequest, NextResponse } from "next/server";
import {
  verifyAdminPassword,
  createAdminSessionToken,
  attachAdminSessionCookie,
} from "@/lib/auth";
import { verifyUserCredentials, getUserByEmailOrUsername } from "@/lib/users";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const { email, username, password, rememberMe } = body;

    if (!password || typeof password !== "string") {
      return NextResponse.json(
        { success: false, error: "Please enter your password." },
        { status: 400 }
      );
    }

    const emailOrUser = (email || username || "").trim();

    // 1. Try database user authentication first
    let user = await verifyUserCredentials(emailOrUser || "admin", password);

    // 2. Fallback / Master Password verification
    if (!user) {
      const isMasterValid = verifyAdminPassword(password);
      if (isMasterValid) {
        // Authenticate as Super Admin
        const superUser = await getUserByEmailOrUsername("admin@nexsolia.com");
        if (superUser) {
          user = {
            id: superUser.id,
            name: superUser.name,
            email: superUser.email,
            role: superUser.role,
            is_active: superUser.is_active,
            created_at: superUser.created_at,
            updated_at: superUser.updated_at,
            last_login_at: superUser.last_login_at,
          };
        } else {
          user = {
            id: 1,
            name: "Super Admin",
            email: "admin@nexsolia.com",
            role: "super_admin",
            is_active: true,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
            last_login_at: null,
          };
        }
      }
    }

    if (!user) {
      // Delay to resist brute-force attacks
      await new Promise((resolve) => setTimeout(resolve, 400));
      return NextResponse.json(
        {
          success: false,
          error: "Invalid email/username or password. Access denied.",
        },
        { status: 401 }
      );
    }

    if (!user.is_active) {
      return NextResponse.json(
        {
          success: false,
          error: "This administrative account has been deactivated.",
        },
        { status: 403 }
      );
    }

    const token = createAdminSessionToken(
      {
        userId: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
      },
      rememberMe !== false
    );

    const res = NextResponse.json({
      success: true,
      message: `Welcome back, ${user.name}!`,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });

    return attachAdminSessionCookie(res, token, rememberMe !== false);
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: `Server authentication error: ${error.message}` },
      { status: 500 }
    );
  }
}
