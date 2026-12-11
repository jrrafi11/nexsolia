import { NextRequest, NextResponse } from "next/server";
import { listInvoices, createInvoice } from "@/lib/invoices";

export async function GET() {
  try {
    const invoices = await listInvoices();
    return NextResponse.json({ success: true, invoices });
  } catch (error: any) {
    if (error?.digest === "NEXT_PRERENDER_INTERRUPTED") throw error;
    return NextResponse.json(
      { success: false, error: error?.message || "Failed to load invoices" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    if (!body.invoice_no || !body.client_name) {
      return NextResponse.json(
        { success: false, error: "Invoice number and client name are required." },
        { status: 400 }
      );
    }

    const invoice = await createInvoice({
      invoice_no: String(body.invoice_no).trim(),
      customer_id: body.customer_id ? Number(body.customer_id) : null,
      quotation_id: body.quotation_id ? Number(body.quotation_id) : null,
      invoice_date: String(body.invoice_date || ""),
      due_date: String(body.due_date || ""),
      solution_subtitle: String(
        body.solution_subtitle || "Nexsolia — Security Solution"
      ),
      payment_status:
        body.payment_status === "paid" || body.payment_status === "partial"
          ? body.payment_status
          : "unpaid",
      client_name: String(body.client_name).trim(),
      client_org: String(body.client_org || "").trim(),
      client_mobile: String(body.client_mobile || "").trim(),
      client_email: String(body.client_email || "").trim(),
      client_address: String(body.client_address || "").trim(),
      items: Array.isArray(body.items) ? body.items : [],
      discount_type: body.discount_type === "percent" ? "percent" : "flat",
      discount: Number(body.discount || 0),
      vat_percent: Number(body.vat_percent || 0),
      amount_paid: Number(body.amount_paid || 0),
      payments: Array.isArray(body.payments) ? body.payments : [],
      stock_deducted: Boolean(body.stock_deducted),
      policy_template_id: body.policy_template_id
        ? Number(body.policy_template_id)
        : null,
      warranty_summary: Array.isArray(body.warranty_summary)
        ? body.warranty_summary
        : [],
      notes: Array.isArray(body.notes) ? body.notes : [],
      include_policy_page: body.include_policy_page !== false,
      policy_heading: String(body.policy_heading || "Warranty & Service Policy"),
      customer_sig_note: String(
        body.customer_sig_note || "Received goods in good condition"
      ),
      auth_sig_note: String(
        body.auth_sig_note || "Smart Home Automation — Security Solution"
      ),
      product_warranty_items: Array.isArray(body.product_warranty_items)
        ? body.product_warranty_items
        : [],
      service_warranty_items: Array.isArray(body.service_warranty_items)
        ? body.service_warranty_items
        : [],
      hardware_policy_items: Array.isArray(body.hardware_policy_items)
        ? body.hardware_policy_items
        : [],
    });

    return NextResponse.json({ success: true, invoice }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error?.message || "Failed to create invoice" },
      { status: 500 }
    );
  }
}
