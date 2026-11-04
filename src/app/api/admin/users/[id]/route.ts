import { NextRequest, NextResponse } from "next/server";
import { getSessionFromRequest } from "@/lib/auth";
import { getUserById, updateUser, deleteUser, UserRole } from "@/lib/users";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = getSessionFromRequest(req);
  if (!session) {
    return NextResponse.json(
      { error: "Unauthorized", message: "Authentication required." },
      { status: 401 }
    );
  }

  if (session.role !== "super_admin") {
    return NextResponse.json(
      { error: "Forbidden", message: "Only Super Admin can access user accounts." },
      { status: 403 }
    );
  }

  const { id } = await params;
  const numId = parseInt(id, 10);
  if (isNaN(numId)) {
    return NextResponse.json({ error: "Invalid user ID" }, { status: 400 });
  }

  const user = await getUserById(numId);
  if (!user) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  return NextResponse.json({ success: true, user });
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = getSessionFromRequest(req);
  if (!session) {
    return NextResponse.json(
      { error: "Unauthorized", message: "Authentication required." },
      { status: 401 }
    );
  }

  if (session.role !== "super_admin") {
    return NextResponse.json(
      { error: "Forbidden", message: "Only Super Admin can edit user accounts." },
      { status: 403 }
    );
  }

  const { id } = await params;
  const numId = parseInt(id, 10);
  if (isNaN(numId)) {
    return NextResponse.json({ error: "Invalid user ID" }, { status: 400 });
  }

  try {
    const body = await req.json().catch(() => ({}));
    const { name, email, password, role, is_active } = body;

    const result = await updateUser(numId, {
      name,
      email,
      password: password || undefined,
      role: role as UserRole | undefined,
      is_active: typeof is_active === "boolean" ? is_active : undefined,
    });

    if (result.error) {
      return NextResponse.json(
        { success: false, error: result.error },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "User account updated successfully.",
      user: result.user,
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: `Failed to update user: ${error.message}` },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = getSessionFromRequest(req);
  if (!session) {
    return NextResponse.json(
      { error: "Unauthorized", message: "Authentication required." },
      { status: 401 }
    );
  }

  if (session.role !== "super_admin") {
    return NextResponse.json(
      { error: "Forbidden", message: "Only Super Admin can delete user accounts." },
      { status: 403 }
    );
  }

  const { id } = await params;
  const numId = parseInt(id, 10);
  if (isNaN(numId)) {
    return NextResponse.json({ error: "Invalid user ID" }, { status: 400 });
  }

  try {
    const result = await deleteUser(numId, session.userId);
    if (!result.success) {
      return NextResponse.json(
        { success: false, error: result.error || "Failed to delete user." },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "User deleted successfully.",
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: `Failed to delete user: ${error.message}` },
      { status: 500 }
    );
  }
}

