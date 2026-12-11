import { NextRequest, NextResponse } from "next/server";
import { listCustomers, createCustomer } from "@/lib/erp";

export async function GET(request: NextRequest) {
  try {
    const search = new URL(request.url).searchParams.get("search") || undefined;
    const customers = await listCustomers(search);
    return NextResponse.json({ success: true, customers });
  } catch (error: any) {
    if (error?.digest === "NEXT_PRERENDER_INTERRUPTED") throw error;
    return NextResponse.json(
      { success: false, error: error?.message || "Failed to load clients" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    if (!body.name || !String(body.name).trim()) {
      return NextResponse.json(
        { success: false, error: "Client name is required" },
        { status: 400 }
      );
    }
    const customer = await createCustomer(body);
    return NextResponse.json({ success: true, customer }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error?.message || "Failed to create client" },
      { status: 500 }
    );
  }
}
