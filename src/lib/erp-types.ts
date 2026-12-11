export interface ErpLineItem {
  id: string;
  item_type?: "product" | "service" | "custom";
  product_id?: number | null;
  service_id?: number | null;
  name: string;
  description: string;
  image?: string;
  qty: number;
  unit_price: number;
}

export interface WarrantyCoverageRow {
  coverage: string;
  period: string;
  charge: string;
}

export interface WarrantyPolicyBullet {
  title: string;
  text: string;
}

export interface CustomerRecord {
  id: number;
  customer_code: string;
  name: string;
  organization: string;
  mobile: string;
  email: string;
  address: string;
  city: string;
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface ServiceRecord {
  id: number;
  service_code: string;
  name: string;
  category: string;
  description: string;
  default_rate: number;
  unit: "flat" | "per_unit" | "per_point" | "per_sqft" | string;
  default_warranty_note: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface PolicyTemplateRecord {
  id: number;
  code: string;
  name: string;
  division_subtitle: string;
  applies_to: "quotation" | "invoice" | "both";
  is_default: boolean;
  page1_warranty_summary: WarrantyCoverageRow[];
  page1_notes: string[];
  page2_heading: string;
  product_warranty_items: WarrantyPolicyBullet[];
  service_warranty_items: WarrantyPolicyBullet[];
  hardware_policy_items: WarrantyPolicyBullet[];
  customer_sig_note: string;
  auth_sig_note: string;
  created_at: string;
  updated_at: string;
}

export type LeadStage =
  | "new"
  | "contacted"
  | "site_survey"
  | "proposal_sent"
  | "negotiation"
  | "won"
  | "lost";

export type LeadSource =
  | "website_contact"
  | "whatsapp"
  | "phone"
  | "referral"
  | "walk_in"
  | "manual";

export interface LeadActivityEntry {
  id: string;
  type: "note" | "call" | "whatsapp" | "site_visit" | "stage_change" | "system";
  message: string;
  by?: string;
  at: string;
}

export interface LeadRecord {
  id: number;
  lead_code: string;
  customer_id: number | null;
  name: string;
  organization: string;
  mobile: string;
  email: string;
  address: string;
  source: LeadSource | string;
  stage: LeadStage;
  property_type: string;
  property_stage: string;
  interested_systems: string[];
  estimated_budget: number;
  assigned_to: string;
  next_followup_at: string;
  notes: string;
  activity_log: LeadActivityEntry[];
  quotation_id: number | null;
  created_at: string;
  updated_at: string;
}

export type QuotationStatus =
  | "draft"
  | "sent"
  | "revised"
  | "accepted"
  | "rejected"
  | "expired"
  | "converted";

export interface QuotationRecord {
  id: number;
  quote_no: string;
  lead_id: number | null;
  customer_id: number | null;
  status: QuotationStatus;
  issue_date: string;
  valid_until: string;
  solution_subtitle: string;
  client_name: string;
  client_org: string;
  client_mobile: string;
  client_email: string;
  client_address: string;
  items: ErpLineItem[];
  discount_type: "flat" | "percent";
  discount_value: number;
  vat_percent: number;
  subtotal: number;
  grand_total: number;
  policy_template_id: number | null;
  warranty_summary: WarrantyCoverageRow[];
  notes: string[];
  include_policy_page: boolean;
  policy_heading: string;
  customer_sig_note: string;
  auth_sig_note: string;
  product_warranty_items: WarrantyPolicyBullet[];
  service_warranty_items: WarrantyPolicyBullet[];
  hardware_policy_items: WarrantyPolicyBullet[];
  converted_invoice_id: number | null;
  created_at: string;
  updated_at: string;
}

export interface InvoicePaymentRecord {
  id: string;
  date: string;
  amount: number;
  method: "Cash" | "bKash" | "Nagad" | "Bank Transfer" | "Cheque" | string;
  reference: string;
  note: string;
}

export interface InvoiceRecord {
  id: number;
  invoice_no: string;
  customer_id: number | null;
  quotation_id: number | null;
  invoice_date: string;
  due_date: string;
  solution_subtitle: string;
  payment_status: "unpaid" | "paid" | "partial";
  client_name: string;
  client_org: string;
  client_mobile: string;
  client_email: string;
  client_address: string;
  items: ErpLineItem[];
  discount_type: "flat" | "percent";
  discount: number;
  vat_percent: number;
  amount_paid: number;
  balance_due: number;
  payments: InvoicePaymentRecord[];
  stock_deducted: boolean;
  policy_template_id: number | null;
  warranty_summary: WarrantyCoverageRow[];
  notes: string[];
  include_policy_page: boolean;
  policy_heading: string;
  customer_sig_note: string;
  auth_sig_note: string;
  product_warranty_items: WarrantyPolicyBullet[];
  service_warranty_items: WarrantyPolicyBullet[];
  hardware_policy_items: WarrantyPolicyBullet[];
  created_at: string;
  updated_at: string;
}

export function computeDocumentFinancials(params: {
  items: ErpLineItem[];
  discount_type?: "flat" | "percent";
  discount_value?: number;
  vat_percent?: number;
  amount_paid?: number;
}) {
  const subtotal = (params.items || []).reduce(
    (sum, it) => sum + Number(it.qty || 0) * Number(it.unit_price || 0),
    0
  );
  const rawDisc = Math.max(0, Number(params.discount_value || 0));
  const discountAmount =
    params.discount_type === "percent"
      ? Math.round((subtotal * Math.min(100, rawDisc)) / 100)
      : Math.min(subtotal, rawDisc);
  const afterDiscount = Math.max(0, subtotal - discountAmount);
  const vatPct = Math.max(0, Number(params.vat_percent || 0));
  const vatAmount = vatPct > 0 ? Math.round((afterDiscount * vatPct) / 100) : 0;
  const grandTotal = afterDiscount + vatAmount;
  const paid = Math.max(0, Number(params.amount_paid || 0));
  const balanceDue = Math.max(0, grandTotal - paid);

  return {
    subtotal,
    discountAmount,
    afterDiscount,
    vatAmount,
    grandTotal,
    amountPaid: paid,
    balanceDue,
  };
}
