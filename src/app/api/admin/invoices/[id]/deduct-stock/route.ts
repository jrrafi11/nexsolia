import { NextRequest, NextResponse } from "next/server";
import { deductInvoiceStock } from "@/lib/invoices";

export async function POST(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const numId = Number(id);
    if (!Number.isFinite(numId)) {
      return NextResponse.json({ success: false, error: "Invalid ID" }, { status: 400 });
    }
    const result = await deductInvoiceStock(numId);
    if (!result.success) {
      return NextResponse.json(
        { success: false, error: result.error || "Stock deduction failed" },
        { status: 400 }
      );
    }
    return NextResponse.json(result);
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error?.message || "Failed to deduct stock" },
      { status: 500 }
    );
  }
}
