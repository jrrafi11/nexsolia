import { NextRequest, NextResponse } from "next/server";
import { createLead } from "@/lib/erp";

/**
 * Public Lead Capture endpoint triggered from /contact consultation form.
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const name = String(body.name || "").trim();
    const mobile = String(body.mobile || body.phone || "").trim();

    if (!name || !mobile) {
      return NextResponse.json(
        { success: false, error: "Full name and phone/WhatsApp number are required." },
        { status: 400 }
      );
    }

    const lead = await createLead({
      name: name.slice(0, 120),
      mobile: mobile.slice(0, 40),
      organization: String(body.organization || "").slice(0, 140),
      email: String(body.email || "").slice(0, 140),
      address: String(body.address || body.notes || "").slice(0, 300),
      source: "website_contact",
      stage: "new",
      property_type: String(body.property_type || "").slice(0, 120),
      property_stage: String(body.property_stage || "").slice(0, 120),
      interested_systems: Array.isArray(body.interested_systems)
        ? body.interested_systems.slice(0, 12).map((s: any) => String(s).slice(0, 120))
        : [],
      estimated_budget: 0,
      assigned_to: "",
      next_followup_at: "",
      notes: String(body.notes || "").slice(0, 1000),
    });

    return NextResponse.json(
      { success: true, lead_code: lead.lead_code, id: lead.id },
      { status: 201 }
    );
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error?.message || "Failed to submit consultation request." },
      { status: 500 }
    );
  }
}
