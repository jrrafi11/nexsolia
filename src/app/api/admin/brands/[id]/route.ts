import { NextRequest, NextResponse } from "next/server";
import { getSessionFromRequest } from "@/lib/auth";
import { getDbBrandById, updateDbBrand, deleteDbBrand } from "@/lib/db";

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
  const brand = await getDbBrandById(id);
  if (!brand) {
    return NextResponse.json({ error: "Brand not found." }, { status: 404 });
  }

  return NextResponse.json({ success: true, brand });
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
      { error: "Forbidden", message: "You do not have permission to edit brands." },
      { status: 403 }
    );
  }

  const { id } = await params;
  try {
    const body = await req.json().catch(() => ({}));
    const updated = await updateDbBrand(id, body);
    if (!updated) {
      return NextResponse.json({ error: "Brand not found." }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      message: "Brand updated successfully.",
      brand: updated,
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: `Failed to update brand: ${error.message}` },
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
      { error: "Forbidden", message: "You do not have permission to delete brands." },
      { status: 403 }
    );
  }

  const { id } = await params;
  try {
    const success = await deleteDbBrand(id);
    if (!success) {
      return NextResponse.json({ error: "Brand not found." }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      message: "Brand deleted successfully.",
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: `Failed to delete brand: ${error.message}` },
      { status: 500 }
    );
  }
}

