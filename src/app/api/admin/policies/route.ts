import { NextRequest, NextResponse } from "next/server";
import { listPolicyTemplates, createPolicyTemplate } from "@/lib/erp";

export async function GET() {
  try {
    const policies = await listPolicyTemplates();
    return NextResponse.json({ success: true, policies });
  } catch (error: any) {
    if (error?.digest === "NEXT_PRERENDER_INTERRUPTED") throw error;
    return NextResponse.json(
      { success: false, error: error?.message || "Failed to load policies" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    if (!body.name || !String(body.name).trim()) {
      return NextResponse.json(
        { success: false, error: "Policy template name is required" },
        { status: 400 }
      );
    }
    const policy = await createPolicyTemplate(body);
    return NextResponse.json({ success: true, policy }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error?.message || "Failed to create policy" },
      { status: 500 }
    );
  }
}
