import { NextRequest, NextResponse } from "next/server";
import { getInvoiceById, updateInvoice, deleteInvoice } from "@/lib/invoices";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const numId = Number(id);
    if (!Number.isFinite(numId)) {
      return NextResponse.json(
        { success: false, error: "Invalid invoice id" },
        { status: 400 }
      );
    }
    const invoice = await getInvoiceById(numId);
    if (!invoice) {
      return NextResponse.json(
        { success: false, error: "Invoice not found" },
        { status: 404 }
      );
    }
    return NextResponse.json({ success: true, invoice });
  } catch (error: any) {
    if (error?.digest === "NEXT_PRERENDER_INTERRUPTED") throw error;
    return NextResponse.json(
      { success: false, error: error?.message || "Failed to fetch invoice" },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const numId = Number(id);
    if (!Number.isFinite(numId)) {
      return NextResponse.json(
        { success: false, error: "Invalid invoice id" },
        { status: 400 }
      );
    }
    const body = await request.json();
    const updated = await updateInvoice(numId, body);
    if (!updated) {
      return NextResponse.json(
        { success: false, error: "Invoice not found" },
        { status: 404 }
      );
    }
    return NextResponse.json({ success: true, invoice: updated });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error?.message || "Failed to update invoice" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const numId = Number(id);
    if (!Number.isFinite(numId)) {
      return NextResponse.json(
        { success: false, error: "Invalid invoice id" },
        { status: 400 }
      );
    }
    await deleteInvoice(numId);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error?.message || "Failed to delete invoice" },
      { status: 500 }
    );
  }
}
