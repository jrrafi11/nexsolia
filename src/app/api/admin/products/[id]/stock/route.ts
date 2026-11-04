import { NextRequest, NextResponse } from "next/server";
import { getSessionFromRequest } from "@/lib/auth";
import { updateDbProductStock } from "@/lib/db";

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
      { error: "Forbidden", message: "You do not have permission to modify inventory stock." },
      { status: 403 }
    );
  }

  const { id } = await params;
  try {
    const body = await req.json().catch(() => ({}));
    const { stock_count, in_stock, stock_text } = body;

    const result = await updateDbProductStock(id, {
      stock_count: stock_count !== undefined ? Number(stock_count) : undefined,
      in_stock: typeof in_stock === "boolean" ? in_stock : undefined,
      stock_text: stock_text || undefined,
    });

    if (!result.success) {
      return NextResponse.json(
        { success: false, error: result.error || "Failed to update stock" },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Stock updated in real-time.",
      product: result.product,
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: `Failed to update stock: ${error.message}` },
      { status: 500 }
    );
  }
}

