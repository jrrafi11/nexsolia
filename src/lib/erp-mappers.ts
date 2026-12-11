import type {
  QuotationRecord,
  InvoiceRecord,
  PolicyTemplateRecord,
  CustomerRecord,
  LeadRecord,
} from "./erp-types";
import type { EditableErpDoc } from "@/components/admin/ErpDocumentEditor";
import type { PrintableErpDocument } from "@/components/admin/ErpDocumentPrint";

export function formatIsoDate(date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

export function addDaysIsoDate(days: number, from = new Date()): string {
  const d = new Date(from.getTime() + days * 86400000);
  return d.toISOString().slice(0, 10);
}

export function pickDefaultPolicy(
  policies: PolicyTemplateRecord[],
  mode: "quotation" | "invoice"
): PolicyTemplateRecord | undefined {
  return (
    policies.find((p) => p.is_default && (p.applies_to === mode || p.applies_to === "both")) ||
    policies.find((p) => p.is_default) ||
    policies[0]
  );
}

export function buildNewEditableDoc(params: {
  mode: "quotation" | "invoice";
  docNo: string;
  defaultPolicy?: PolicyTemplateRecord;
  customer?: CustomerRecord | null;
  lead?: LeadRecord | null;
}): EditableErpDoc {
  const { mode, docNo, defaultPolicy, customer, lead } = params;
  const issueDate = formatIsoDate();
  const secondaryDate = addDaysIsoDate(mode === "quotation" ? 15 : 7);

  const clientName = lead?.name || customer?.name || "";
  const clientOrg = lead?.organization || customer?.organization || "";
  const clientMobile = lead?.mobile || customer?.mobile || "";
  const clientEmail = lead?.email || customer?.email || "";
  const clientAddress = lead?.address || customer?.address || "";

  const leadSubtitle =
    lead?.interested_systems && lead.interested_systems.length > 0
      ? `Smart Automation Proposal (${lead.interested_systems.join(", ")})`
      : "";

  const baseNotes = defaultPolicy?.page1_notes ? [...defaultPolicy.page1_notes] : [];
  if (lead?.notes && !baseNotes.some((n) => n.includes(lead.lead_code))) {
    baseNotes.push(`Reference ${lead.lead_code}: ${lead.notes}`);
  }

  return {
    id: 0,
    docNo,
    leadId: lead?.id ?? null,
    customerId: customer?.id ?? lead?.customer_id ?? null,
    quotationId: null,
    convertedInvoiceId: null,
    status: mode === "quotation" ? "draft" : "unpaid",
    issueDate,
    secondaryDate,
    solutionSubtitle:
      leadSubtitle ||
      defaultPolicy?.division_subtitle ||
      "Nexsolia Smart Home, Access Control & Building Automation Division",
    clientName,
    clientOrg,
    clientMobile,
    clientEmail,
    clientAddress,
    items: [],
    discountType: "flat",
    discountValue: 0,
    vatPercent: 0,
    amountPaid: 0,
    payments: [],
    stockDeducted: false,
    policyTemplateId: defaultPolicy?.id ?? null,
    warrantySummary: defaultPolicy?.page1_warranty_summary
      ? [...defaultPolicy.page1_warranty_summary]
      : [],
    notes: baseNotes,
    includePolicyPage: true,
    policyHeading:
      defaultPolicy?.page2_heading || "Nexsolia Smart Automation Warranty & Service Policy",
    customerSigNote: defaultPolicy?.customer_sig_note || "Client Acceptance Signature & Date",
    authSigNote: defaultPolicy?.auth_sig_note || "For Nexsolia — Authorized Signatory",
    productWarrantyItems: defaultPolicy?.product_warranty_items
      ? [...defaultPolicy.product_warranty_items]
      : [],
    serviceWarrantyItems: defaultPolicy?.service_warranty_items
      ? [...defaultPolicy.service_warranty_items]
      : [],
    hardwarePolicyItems: defaultPolicy?.hardware_policy_items
      ? [...defaultPolicy.hardware_policy_items]
      : [],
  };
}

export function quotationToEditableDoc(q: QuotationRecord): EditableErpDoc {
  return {
    id: q.id,
    docNo: q.quote_no,
    leadId: q.lead_id,
    customerId: q.customer_id,
    quotationId: null,
    convertedInvoiceId: q.converted_invoice_id,
    status: q.status,
    issueDate: q.issue_date,
    secondaryDate: q.valid_until,
    solutionSubtitle: q.solution_subtitle,
    clientName: q.client_name,
    clientOrg: q.client_org,
    clientMobile: q.client_mobile,
    clientEmail: q.client_email,
    clientAddress: q.client_address,
    items: q.items || [],
    discountType: q.discount_type || "flat",
    discountValue: Number(q.discount_value || 0),
    vatPercent: Number(q.vat_percent || 0),
    amountPaid: 0,
    payments: [],
    stockDeducted: false,
    policyTemplateId: q.policy_template_id,
    warrantySummary: q.warranty_summary || [],
    notes: q.notes || [],
    includePolicyPage: q.include_policy_page !== false,
    policyHeading: q.policy_heading,
    customerSigNote: q.customer_sig_note,
    authSigNote: q.auth_sig_note,
    productWarrantyItems: q.product_warranty_items || [],
    serviceWarrantyItems: q.service_warranty_items || [],
    hardwarePolicyItems: q.hardware_policy_items || [],
  };
}

export function invoiceToEditableDoc(inv: InvoiceRecord): EditableErpDoc {
  return {
    id: inv.id,
    docNo: inv.invoice_no,
    leadId: null,
    customerId: inv.customer_id,
    quotationId: inv.quotation_id,
    convertedInvoiceId: null,
    status: inv.payment_status,
    issueDate: inv.invoice_date,
    secondaryDate: inv.due_date || inv.invoice_date,
    solutionSubtitle: inv.solution_subtitle,
    clientName: inv.client_name,
    clientOrg: inv.client_org,
    clientMobile: inv.client_mobile,
    clientEmail: inv.client_email,
    clientAddress: inv.client_address,
    items: inv.items || [],
    discountType: inv.discount_type || "flat",
    discountValue: Number(inv.discount || 0),
    vatPercent: Number(inv.vat_percent || 0),
    amountPaid: Number(inv.amount_paid || 0),
    payments: inv.payments || [],
    stockDeducted: Boolean(inv.stock_deducted),
    policyTemplateId: inv.policy_template_id,
    warrantySummary: inv.warranty_summary || [],
    notes: inv.notes || [],
    includePolicyPage: inv.include_policy_page !== false,
    policyHeading: inv.policy_heading,
    customerSigNote: inv.customer_sig_note,
    authSigNote: inv.auth_sig_note,
    productWarrantyItems: inv.product_warranty_items || [],
    serviceWarrantyItems: inv.service_warranty_items || [],
    hardwarePolicyItems: inv.hardware_policy_items || [],
  };
}

function quotationStatusTone(
  status: string
): PrintableErpDocument["statusTone"] {
  switch (status) {
    case "accepted":
      return "emerald";
    case "converted":
      return "purple";
    case "sent":
    case "revised":
      return "blue";
    case "rejected":
    case "expired":
      return "rose";
    default:
      return "slate";
  }
}

function invoiceStatusTone(status: string): PrintableErpDocument["statusTone"] {
  switch (status) {
    case "paid":
      return "emerald";
    case "partial":
      return "amber";
    default:
      return "rose";
  }
}

export function quotationToPrintableDoc(q: QuotationRecord): PrintableErpDocument {
  return {
    mode: "quotation",
    docNo: q.quote_no,
    issueDate: q.issue_date,
    secondaryDateLabel: "Valid Until",
    secondaryDateValue: q.valid_until || q.issue_date,
    statusLabel: q.status.toUpperCase(),
    statusTone: quotationStatusTone(q.status),
    solutionSubtitle: q.solution_subtitle,
    clientName: q.client_name,
    clientOrg: q.client_org,
    clientMobile: q.client_mobile,
    clientEmail: q.client_email,
    clientAddress: q.client_address,
    items: q.items || [],
    discountType: q.discount_type || "flat",
    discountValue: Number(q.discount_value || 0),
    vatPercent: Number(q.vat_percent || 0),
    warrantySummary: q.warranty_summary || [],
    notes: q.notes || [],
    includePolicyPage: q.include_policy_page !== false,
    policyHeading: q.policy_heading,
    customerSigNote: q.customer_sig_note,
    authSigNote: q.auth_sig_note,
    productWarrantyItems: q.product_warranty_items || [],
    serviceWarrantyItems: q.service_warranty_items || [],
    hardwarePolicyItems: q.hardware_policy_items || [],
  };
}

export function invoiceToPrintableDoc(inv: InvoiceRecord): PrintableErpDocument {
  return {
    mode: "invoice",
    docNo: inv.invoice_no,
    issueDate: inv.invoice_date,
    secondaryDateLabel: "Due Date",
    secondaryDateValue: inv.due_date || inv.invoice_date,
    statusLabel: inv.payment_status.toUpperCase(),
    statusTone: invoiceStatusTone(inv.payment_status),
    solutionSubtitle: inv.solution_subtitle,
    clientName: inv.client_name,
    clientOrg: inv.client_org,
    clientMobile: inv.client_mobile,
    clientEmail: inv.client_email,
    clientAddress: inv.client_address,
    items: inv.items || [],
    discountType: inv.discount_type || "flat",
    discountValue: Number(inv.discount || 0),
    vatPercent: Number(inv.vat_percent || 0),
    amountPaid: Number(inv.amount_paid || 0),
    payments: inv.payments || [],
    warrantySummary: inv.warranty_summary || [],
    notes: inv.notes || [],
    includePolicyPage: inv.include_policy_page !== false,
    policyHeading: inv.policy_heading,
    customerSigNote: inv.customer_sig_note,
    authSigNote: inv.auth_sig_note,
    productWarrantyItems: inv.product_warranty_items || [],
    serviceWarrantyItems: inv.service_warranty_items || [],
    hardwarePolicyItems: inv.hardware_policy_items || [],
  };
}
