import { NextRequest, NextResponse } from "next/server";
import { getSessionFromRequest } from "@/lib/auth";
import { getDbCategoryById, updateDbCategory, deleteDbCategory } from "@/lib/db";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = getSessionFromRequest(req);
  if (!session) {
    return NextResponse.json(
      { error: "Unauthorized", message: "Admin authentication required." },
      { status: 401 }
    );
  }

  const { id } = await params;
  const category = await getDbCategoryById(id);
  if (!category) {
    return NextResponse.json({ error: "Category not found." }, { status: 404 });
  }

  return NextResponse.json({ success: true, category });
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = getSessionFromRequest(req);
  if (!session) {
    return NextResponse.json(
      { error: "Unauthorized", message: "Admin authentication required." },
      { status: 401 }
    );
  }

  if (session.role === "order_manager" || session.role === "viewer") {
    return NextResponse.json(
      { error: "Forbidden", message: "You do not have permission to edit categories." },
      { status: 403 }
    );
  }

  const { id } = await params;
  try {
    const body = await req.json().catch(() => ({}));
    const updated = await updateDbCategory(id, body);
    if (!updated) {
      return NextResponse.json({ error: "Category not found." }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      message: "Category updated successfully.",
      category: updated,
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: `Failed to update category: ${error.message}` },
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
      { error: "Unauthorized", message: "Admin authentication required." },
      { status: 401 }
    );
  }

  if (session.role === "order_manager" || session.role === "viewer") {
    return NextResponse.json(
      { error: "Forbidden", message: "You do not have permission to delete categories." },
      { status: 403 }
    );
  }

  const { id } = await params;
  try {
    const success = await deleteDbCategory(id);
    if (!success) {
      return NextResponse.json({ error: "Category not found." }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      message: "Category deleted successfully.",
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: `Failed to delete category: ${error.message}` },
      { status: 500 }
    );
  }
}

