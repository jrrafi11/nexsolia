import { NextRequest, NextResponse } from "next/server";
import { listQuotations, createQuotation } from "@/lib/erp";

export async function GET() {
  try {
    const quotations = await listQuotations();
    return NextResponse.json({ success: true, quotations });
  } catch (error: any) {
    if (error?.digest === "NEXT_PRERENDER_INTERRUPTED") throw error;
    return NextResponse.json(
      { success: false, error: error?.message || "Failed to load quotations" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    if (!body.quote_no || !body.client_name) {
      return NextResponse.json(
        { success: false, error: "Quotation number and client name are required." },
        { status: 400 }
      );
    }
    const quotation = await createQuotation(body);
    return NextResponse.json({ success: true, quotation }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error?.message || "Failed to create quotation" },
      { status: 500 }
    );
  }
}
