import { NextRequest, NextResponse } from "next/server";
import { recordInvoicePayment, removeInvoicePayment } from "@/lib/invoices";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const numId = Number(id);
    if (!Number.isFinite(numId)) {
      return NextResponse.json({ success: false, error: "Invalid ID" }, { status: 400 });
    }
    const body = await request.json();
    const amount = Number(body.amount || 0);
    if (amount <= 0) {
      return NextResponse.json(
        { success: false, error: "Payment amount must be greater than zero." },
        { status: 400 }
      );
    }
    const invoice = await recordInvoicePayment(numId, {
      date: String(body.date || new Date().toISOString().slice(0, 10)),
      amount,
      method: String(body.method || "Cash"),
      reference: String(body.reference || ""),
      note: String(body.note || ""),
    });
    if (!invoice) {
      return NextResponse.json({ success: false, error: "Invoice not found" }, { status: 404 });
    }
    return NextResponse.json({ success: true, invoice });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error?.message || "Failed to record payment" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const numId = Number(id);
    const paymentId = new URL(request.url).searchParams.get("paymentId") || "";
    if (!Number.isFinite(numId) || !paymentId) {
      return NextResponse.json({ success: false, error: "Invalid parameters" }, { status: 400 });
    }
    const invoice = await removeInvoicePayment(numId, paymentId);
    if (!invoice) {
      return NextResponse.json({ success: false, error: "Invoice not found" }, { status: 404 });
    }
    return NextResponse.json({ success: true, invoice });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error?.message || "Failed to remove payment" },
      { status: 500 }
    );
  }
}
