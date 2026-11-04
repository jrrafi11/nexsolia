import { NextRequest, NextResponse } from "next/server";
import { getSessionFromRequest } from "@/lib/auth";
import { getAllUsers, createUser, UserRole } from "@/lib/users";

export async function GET(req: NextRequest) {
  const session = getSessionFromRequest(req);
  if (!session) {
    return NextResponse.json(
      { error: "Unauthorized", message: "Authentication required." },
      { status: 401 }
    );
  }

  if (session.role !== "super_admin") {
    return NextResponse.json(
      { error: "Forbidden", message: "Only Super Admin can view team members." },
      { status: 403 }
    );
  }

  try {
    const users = await getAllUsers();
    return NextResponse.json({ success: true, users });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: `Failed to fetch users: ${error.message}` },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const session = getSessionFromRequest(req);
  if (!session) {
    return NextResponse.json(
      { error: "Unauthorized", message: "Authentication required." },
      { status: 401 }
    );
  }

  if (session.role !== "super_admin") {
    return NextResponse.json(
      { error: "Forbidden", message: "Only Super Admin can create user accounts." },
      { status: 403 }
    );
  }

  try {
    const body = await req.json().catch(() => ({}));
    const { name, email, password, role, is_active } = body;

    if (!name || !email || !password || !role) {
      return NextResponse.json(
        {
          success: false,
          error: "Full name, email address, password, and role are all required.",
        },
        { status: 400 }
      );
    }

    const result = await createUser({
      name,
      email,
      password,
      role: role as UserRole,
      is_active: is_active !== false,
    });

    if (result.error) {
      return NextResponse.json(
        { success: false, error: result.error },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "User account created successfully.",
      user: result.user,
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: `Failed to create user: ${error.message}` },
      { status: 500 }
    );
  }
}

