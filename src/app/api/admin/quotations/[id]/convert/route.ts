import { NextRequest, NextResponse } from "next/server";
import { convertQuotationToInvoice } from "@/lib/erp";

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const numId = Number(id);
    if (!Number.isFinite(numId)) {
      return NextResponse.json({ success: false, error: "Invalid ID" }, { status: 400 });
    }
    const invoice = await convertQuotationToInvoice(numId);
    return NextResponse.json({ success: true, invoice }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error?.message || "Failed to convert quotation" },
      { status: 500 }
    );
  }
}
