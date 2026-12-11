import { NextRequest, NextResponse } from "next/server";
import { listLeads, createLead } from "@/lib/erp";

export async function GET() {
  try {
    const leads = await listLeads();
    return NextResponse.json({ success: true, leads });
  } catch (error: any) {
    if (error?.digest === "NEXT_PRERENDER_INTERRUPTED") throw error;
    return NextResponse.json(
      { success: false, error: error?.message || "Failed to load leads" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    if (!body.name || !body.mobile) {
      return NextResponse.json(
        { success: false, error: "Lead name and mobile are required" },
        { status: 400 }
      );
    }
    const lead = await createLead(body);
    return NextResponse.json({ success: true, lead }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error?.message || "Failed to create lead" },
      { status: 500 }
    );
  }
}
