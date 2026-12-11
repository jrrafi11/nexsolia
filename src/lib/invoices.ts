import fs from "fs";
import path from "path";
import { pool, pgConnected, ensureInit, updateDbProductStock } from "./db";
import {
  type ErpLineItem,
  type WarrantyCoverageRow,
  type WarrantyPolicyBullet,
  type InvoicePaymentRecord,
  type InvoiceRecord,
  computeDocumentFinancials,
} from "./erp-types";

export type {
  ErpLineItem,
  ErpLineItem as InvoiceLineItem,
  WarrantyCoverageRow,
  WarrantyPolicyBullet,
  InvoicePaymentRecord,
  InvoiceRecord,
};

const INVOICES_STORE_PATH = path.join(
  process.cwd(),
  "src",
  "data",
  "invoices-store.json"
);

export const DEFAULT_SEED_INVOICE: InvoiceRecord = {
  id: 1,
  invoice_no: "NXS-2026-001",
  customer_id: 1,
  quotation_id: null,
  invoice_date: "10 December 2026",
  due_date: "10 December 2026",
  solution_subtitle: "Nexsolia — Security Solution",
  payment_status: "unpaid",
  client_name: "Symum Razu",
  client_org: "Reliance Universal School",
  client_mobile: "01711371696",
  client_email: "",
  client_address:
    "Room No. 202 (1st Floor), Peerjangi Mazar Masjid Complex, Motijheel, Dhaka-1000",
  items: [
    {
      id: "item-1",
      item_type: "product",
      product_id: null,
      service_id: null,
      name: "Tuya Wi-Fi Camera",
      description:
        "WiFi 5G/2.4GHz Indoor Video Surveillance Cam Auto Tracking PTZ Security Cameras",
      image: "/uploads/invoices/sample-tuya-camera.png",
      qty: 3,
      unit_price: 3600,
    },
    {
      id: "item-2",
      item_type: "product",
      product_id: null,
      service_id: null,
      name: "Faster 64 GB Memory Card",
      description: "High speed memory card compatible with CC camera",
      image: "/uploads/invoices/sample-memory-card.png",
      qty: 2,
      unit_price: 1350,
    },
    {
      id: "item-3",
      item_type: "service",
      product_id: null,
      service_id: 1,
      name: "Installation & Service Charge",
      description:
        "On-site 3 camera setups, 2 cameras repositioning, pairing, configuration",
      image: "",
      qty: 1,
      unit_price: 2000,
    },
  ],
  discount_type: "flat",
  discount: 0,
  vat_percent: 0,
  amount_paid: 0,
  balance_due: 15500,
  payments: [],
  stock_deducted: false,
  policy_template_id: 1,
  warranty_summary: [
    {
      coverage: "3 Camera & 2 Memory cards",
      period: "Refer to the accompanying Policy Document.",
      charge: "Refer to the accompanying Policy Document.",
    },
    {
      coverage: "Service",
      period: "Refer to the accompanying Policy Document.",
      charge: "Refer to the accompanying Policy Document.",
    },
  ],
  notes: ["Prices are per unit and exclude VAT unless stated otherwise."],
  include_policy_page: true,
  policy_heading: "Warranty & Service Policy",
  customer_sig_note: "Received goods in good condition",
  auth_sig_note: "Smart Home Automation — Security Solution",
  product_warranty_items: [
    {
      title: "Tuya Wi-Fi Camera",
      text: "3 Years official warranty from the date of invoice.",
    },
    {
      title: "Faster 64 GB Memory Card",
      text: "3 Years warranty from the date of invoice. The original packaging (box/packet) must be preserved and presented when claiming warranty service.",
    },
  ],
  service_warranty_items: [
    {
      title: "Year 1 (After Installation)",
      text: "100% Free service warranty (covers remote troubleshooting, on-site fault visits, configuration & app/firmware updates).",
    },
    {
      title: "From Year 2 Onwards",
      text: "Paid service applies; charges will be determined based on the type and scope of service required.",
    },
  ],
  hardware_policy_items: [
    {
      title: "Manufacturing & Internal Defects (Covered)",
      text: "If any camera or memory card stops functioning automatically due to internal hardware or manufacturing defects under normal usage, it will be repaired or replaced free of cost within the 3-year warranty period.",
    },
    {
      title: "External Damage Exclusions (Not Covered)",
      text: "Warranty will be void and no free claim will be applicable if damage occurs due to external causes — including physical impact, drops, breakage, water/liquid or moisture exposure, electrical short-circuit, high voltage fluctuation, lightning, burn marks, misuse, or unauthorized repair/tampering.",
    },
    {
      title: "Replacement Processing Time",
      text: "In the event of a valid warranty replacement, a processing period of 15–20 working days is required for technical verification and replacement delivery.",
    },
    {
      title: "Claim Requirement",
      text: "This original invoice must be preserved and presented to avail any product or service warranty.",
    },
  ],
  created_at: "2026-12-10T06:00:00.000Z",
  updated_at: "2026-12-10T06:00:00.000Z",
};

let tableReady = false;

async function ensureInvoicesTable(): Promise<void> {
  await ensureInit();
  if (!pgConnected || !pool || tableReady) return;
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS nexsolia_invoices (
        id SERIAL PRIMARY KEY,
        invoice_no TEXT UNIQUE NOT NULL,
        customer_id INTEGER,
        quotation_id INTEGER,
        invoice_date TEXT NOT NULL,
        due_date TEXT DEFAULT '',
        solution_subtitle TEXT DEFAULT 'Nexsolia — Security Solution',
        payment_status TEXT DEFAULT 'unpaid',
        client_name TEXT NOT NULL,
        client_org TEXT DEFAULT '',
        client_mobile TEXT DEFAULT '',
        client_email TEXT DEFAULT '',
        client_address TEXT DEFAULT '',
        items JSONB DEFAULT '[]'::jsonb,
        discount_type TEXT DEFAULT 'flat',
        discount NUMERIC DEFAULT 0,
        vat_percent NUMERIC DEFAULT 0,
        amount_paid NUMERIC(12, 2) DEFAULT 0,
        balance_due NUMERIC(12, 2) DEFAULT 0,
        payments JSONB DEFAULT '[]'::jsonb,
        stock_deducted BOOLEAN DEFAULT FALSE,
        policy_template_id INTEGER,
        warranty_summary JSONB DEFAULT '[]'::jsonb,
        notes JSONB DEFAULT '[]'::jsonb,
        include_policy_page BOOLEAN DEFAULT TRUE,
        policy_heading TEXT DEFAULT 'Warranty & Service Policy',
        customer_sig_note TEXT DEFAULT 'Received goods in good condition',
        auth_sig_note TEXT DEFAULT 'Smart Home Automation — Security Solution',
        product_warranty_items JSONB DEFAULT '[]'::jsonb,
        service_warranty_items JSONB DEFAULT '[]'::jsonb,
        hardware_policy_items JSONB DEFAULT '[]'::jsonb,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );
    `);

    await pool.query(`
      ALTER TABLE nexsolia_invoices ADD COLUMN IF NOT EXISTS customer_id INTEGER;
      ALTER TABLE nexsolia_invoices ADD COLUMN IF NOT EXISTS quotation_id INTEGER;
      ALTER TABLE nexsolia_invoices ADD COLUMN IF NOT EXISTS due_date TEXT DEFAULT '';
      ALTER TABLE nexsolia_invoices ADD COLUMN IF NOT EXISTS discount_type TEXT DEFAULT 'flat';
      ALTER TABLE nexsolia_invoices ADD COLUMN IF NOT EXISTS amount_paid NUMERIC(12, 2) DEFAULT 0;
      ALTER TABLE nexsolia_invoices ADD COLUMN IF NOT EXISTS balance_due NUMERIC(12, 2) DEFAULT 0;
      ALTER TABLE nexsolia_invoices ADD COLUMN IF NOT EXISTS payments JSONB DEFAULT '[]'::jsonb;
      ALTER TABLE nexsolia_invoices ADD COLUMN IF NOT EXISTS stock_deducted BOOLEAN DEFAULT FALSE;
      ALTER TABLE nexsolia_invoices ADD COLUMN IF NOT EXISTS policy_template_id INTEGER;
      ALTER TABLE nexsolia_invoices ADD COLUMN IF NOT EXISTS policy_heading TEXT DEFAULT 'Warranty & Service Policy';
      ALTER TABLE nexsolia_invoices ADD COLUMN IF NOT EXISTS customer_sig_note TEXT DEFAULT 'Received goods in good condition';
      ALTER TABLE nexsolia_invoices ADD COLUMN IF NOT EXISTS auth_sig_note TEXT DEFAULT 'Smart Home Automation — Security Solution';
    `);

    const cntRes = await pool.query("SELECT COUNT(*) FROM nexsolia_invoices");
    if (Number(cntRes.rows[0].count) === 0) {
      const s = DEFAULT_SEED_INVOICE;
      await pool.query(
        `INSERT INTO nexsolia_invoices (
          invoice_no, customer_id, quotation_id, invoice_date, due_date, solution_subtitle, payment_status,
          client_name, client_org, client_mobile, client_email, client_address,
          items, discount_type, discount, vat_percent, amount_paid, balance_due, payments,
          stock_deducted, policy_template_id, warranty_summary, notes,
          include_policy_page, policy_heading, customer_sig_note, auth_sig_note,
          product_warranty_items, service_warranty_items, hardware_policy_items
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13::jsonb,$14,$15,$16,$17,$18,$19::jsonb,$20,$21,$22::jsonb,$23::jsonb,$24,$25,$26,$27,$28::jsonb,$29::jsonb,$30::jsonb)`,
        [
          s.invoice_no,
          s.customer_id,
          s.quotation_id,
          s.invoice_date,
          s.due_date,
          s.solution_subtitle,
          s.payment_status,
          s.client_name,
          s.client_org,
          s.client_mobile,
          s.client_email,
          s.client_address,
          JSON.stringify(s.items),
          s.discount_type,
          s.discount,
          s.vat_percent,
          s.amount_paid,
          s.balance_due,
          JSON.stringify(s.payments),
          s.stock_deducted,
          s.policy_template_id,
          JSON.stringify(s.warranty_summary),
          JSON.stringify(s.notes),
          s.include_policy_page,
          s.policy_heading,
          s.customer_sig_note,
          s.auth_sig_note,
          JSON.stringify(s.product_warranty_items),
          JSON.stringify(s.service_warranty_items),
          JSON.stringify(s.hardware_policy_items),
        ]
      );
    }
    tableReady = true;
  } catch (err) {
    console.warn("ensureInvoicesTable failed, using local fallback:", err);
  }
}

function readLocalInvoices(): InvoiceRecord[] {
  try {
    if (!fs.existsSync(INVOICES_STORE_PATH)) {
      fs.writeFileSync(
        INVOICES_STORE_PATH,
        JSON.stringify([DEFAULT_SEED_INVOICE], null, 2),
        "utf8"
      );
      return [DEFAULT_SEED_INVOICE];
    }
    const raw = fs.readFileSync(INVOICES_STORE_PATH, "utf8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0
      ? parsed.map(normalizeRow)
      : [DEFAULT_SEED_INVOICE];
  } catch {
    return [DEFAULT_SEED_INVOICE];
  }
}

function writeLocalInvoices(list: InvoiceRecord[]) {
  try {
    fs.writeFileSync(
      INVOICES_STORE_PATH,
      JSON.stringify(list, null, 2),
      "utf8"
    );
  } catch (err) {
    console.warn("Failed to write local invoices store:", err);
  }
}

function normalizeRow(r: any): InvoiceRecord {
  const items: ErpLineItem[] = Array.isArray(r.items) ? r.items : [];
  const discountType = r.discount_type === "percent" ? "percent" : "flat";
  const discount = Number(r.discount || 0);
  const vatPercent = Number(r.vat_percent || 0);
  const payments: InvoicePaymentRecord[] = Array.isArray(r.payments)
    ? r.payments
    : [];

  const paidFromLedger =
    payments.length > 0
      ? payments.reduce((sum, p) => sum + Number(p.amount || 0), 0)
      : Number(r.amount_paid || 0);

  const fin = computeDocumentFinancials({
    items,
    discount_type: discountType,
    discount_value: discount,
    vat_percent: vatPercent,
    amount_paid: paidFromLedger,
  });

  const derivedStatus: "unpaid" | "paid" | "partial" =
    r.payment_status === "paid" || (fin.grandTotal > 0 && fin.balanceDue <= 0 && paidFromLedger > 0)
      ? "paid"
      : r.payment_status === "partial" || (paidFromLedger > 0 && fin.balanceDue > 0)
      ? "partial"
      : "unpaid";

  return {
    id: Number(r.id),
    invoice_no: String(r.invoice_no || ""),
    customer_id: r.customer_id ? Number(r.customer_id) : null,
    quotation_id: r.quotation_id ? Number(r.quotation_id) : null,
    invoice_date: String(r.invoice_date || ""),
    due_date: String(r.due_date || ""),
    solution_subtitle: String(
      r.solution_subtitle || "Nexsolia — Security Solution"
    ),
    payment_status: derivedStatus,
    client_name: String(r.client_name || ""),
    client_org: String(r.client_org || ""),
    client_mobile: String(r.client_mobile || ""),
    client_email: String(r.client_email || ""),
    client_address: String(r.client_address || ""),
    items,
    discount_type: discountType,
    discount,
    vat_percent: vatPercent,
    amount_paid: paidFromLedger,
    balance_due: fin.balanceDue,
    payments,
    stock_deducted: Boolean(r.stock_deducted),
    policy_template_id: r.policy_template_id
      ? Number(r.policy_template_id)
      : null,
    warranty_summary: Array.isArray(r.warranty_summary)
      ? r.warranty_summary
      : [],
    notes: Array.isArray(r.notes) ? r.notes : [],
    include_policy_page: r.include_policy_page !== false,
    policy_heading: String(r.policy_heading || "Warranty & Service Policy"),
    customer_sig_note: String(
      r.customer_sig_note || "Received goods in good condition"
    ),
    auth_sig_note: String(
      r.auth_sig_note || "Smart Home Automation — Security Solution"
    ),
    product_warranty_items: Array.isArray(r.product_warranty_items)
      ? r.product_warranty_items
      : [],
    service_warranty_items: Array.isArray(r.service_warranty_items)
      ? r.service_warranty_items
      : [],
    hardware_policy_items: Array.isArray(r.hardware_policy_items)
      ? r.hardware_policy_items
      : [],
    created_at: r.created_at
      ? new Date(r.created_at).toISOString()
      : new Date().toISOString(),
    updated_at: r.updated_at
      ? new Date(r.updated_at).toISOString()
      : new Date().toISOString(),
  };
}

export async function listInvoices(): Promise<InvoiceRecord[]> {
  await ensureInvoicesTable();
  if (pgConnected && pool) {
    try {
      const res = await pool.query(
        "SELECT * FROM nexsolia_invoices ORDER BY id DESC"
      );
      return res.rows.map(normalizeRow);
    } catch (err) {
      console.warn("PG listInvoices error:", err);
    }
  }
  return readLocalInvoices().sort((a, b) => b.id - a.id);
}

export async function getInvoiceById(id: number): Promise<InvoiceRecord | null> {
  await ensureInvoicesTable();
  if (pgConnected && pool) {
    try {
      const res = await pool.query(
        "SELECT * FROM nexsolia_invoices WHERE id = $1",
        [id]
      );
      if (res.rows.length > 0) return normalizeRow(res.rows[0]);
      return null;
    } catch (err) {
      console.warn("PG getInvoiceById error:", err);
    }
  }
  return readLocalInvoices().find((i) => i.id === id) || null;
}

export async function getNextInvoiceNumber(): Promise<string> {
  const existing = await listInvoices();
  const year = new Date().getFullYear();
  let maxSeq = 0;
  for (const inv of existing) {
    const m = inv.invoice_no.match(/(\d+)$/);
    if (m) maxSeq = Math.max(maxSeq, Number(m[1]));
  }
  return `NXS-${year}-${String(maxSeq + 1).padStart(3, "0")}`;
}

export async function createInvoice(
  data: Partial<Omit<InvoiceRecord, "id" | "created_at" | "updated_at">> & {
    invoice_no: string;
    client_name: string;
  }
): Promise<InvoiceRecord> {
  await ensureInvoicesTable();
  const normalized = normalizeRow({ ...data, id: 0 });

  if (pgConnected && pool) {
    const res = await pool.query(
      `INSERT INTO nexsolia_invoices (
        invoice_no, customer_id, quotation_id, invoice_date, due_date, solution_subtitle, payment_status,
        client_name, client_org, client_mobile, client_email, client_address,
        items, discount_type, discount, vat_percent, amount_paid, balance_due, payments,
        stock_deducted, policy_template_id, warranty_summary, notes,
        include_policy_page, policy_heading, customer_sig_note, auth_sig_note,
        product_warranty_items, service_warranty_items, hardware_policy_items
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13::jsonb,$14,$15,$16,$17,$18,$19::jsonb,$20,$21,$22::jsonb,$23::jsonb,$24,$25,$26,$27,$28::jsonb,$29::jsonb,$30::jsonb)
      RETURNING *`,
      [
        normalized.invoice_no,
        normalized.customer_id,
        normalized.quotation_id,
        normalized.invoice_date,
        normalized.due_date,
        normalized.solution_subtitle,
        normalized.payment_status,
        normalized.client_name,
        normalized.client_org,
        normalized.client_mobile,
        normalized.client_email,
        normalized.client_address,
        JSON.stringify(normalized.items),
        normalized.discount_type,
        normalized.discount,
        normalized.vat_percent,
        normalized.amount_paid,
        normalized.balance_due,
        JSON.stringify(normalized.payments),
        normalized.stock_deducted,
        normalized.policy_template_id,
        JSON.stringify(normalized.warranty_summary),
        JSON.stringify(normalized.notes),
        normalized.include_policy_page,
        normalized.policy_heading,
        normalized.customer_sig_note,
        normalized.auth_sig_note,
        JSON.stringify(normalized.product_warranty_items),
        JSON.stringify(normalized.service_warranty_items),
        JSON.stringify(normalized.hardware_policy_items),
      ]
    );
    const created = normalizeRow(res.rows[0]);
    const local = readLocalInvoices();
    writeLocalInvoices([created, ...local.filter((x) => x.id !== created.id)]);
    return created;
  }

  const local = readLocalInvoices();
  const nextId = local.reduce((m, x) => Math.max(m, x.id), 0) + 1;
  const now = new Date().toISOString();
  const created: InvoiceRecord = {
    ...normalized,
    id: nextId,
    created_at: now,
    updated_at: now,
  };
  writeLocalInvoices([created, ...local]);
  return created;
}

export async function updateInvoice(
  id: number,
  data: Partial<Omit<InvoiceRecord, "id" | "created_at" | "updated_at">>
): Promise<InvoiceRecord | null> {
  await ensureInvoicesTable();
  const existing = await getInvoiceById(id);
  if (!existing) return null;

  const merged = normalizeRow({
    ...existing,
    ...data,
    id,
    updated_at: new Date().toISOString(),
  });

  if (pgConnected && pool) {
    const res = await pool.query(
      `UPDATE nexsolia_invoices SET
        invoice_no = $1,
        customer_id = $2,
        quotation_id = $3,
        invoice_date = $4,
        due_date = $5,
        solution_subtitle = $6,
        payment_status = $7,
        client_name = $8,
        client_org = $9,
        client_mobile = $10,
        client_email = $11,
        client_address = $12,
        items = $13::jsonb,
        discount_type = $14,
        discount = $15,
        vat_percent = $16,
        amount_paid = $17,
        balance_due = $18,
        payments = $19::jsonb,
        stock_deducted = $20,
        policy_template_id = $21,
        warranty_summary = $22::jsonb,
        notes = $23::jsonb,
        include_policy_page = $24,
        policy_heading = $25,
        customer_sig_note = $26,
        auth_sig_note = $27,
        product_warranty_items = $28::jsonb,
        service_warranty_items = $29::jsonb,
        hardware_policy_items = $30::jsonb,
        updated_at = NOW()
      WHERE id = $31
      RETURNING *`,
      [
        merged.invoice_no,
        merged.customer_id,
        merged.quotation_id,
        merged.invoice_date,
        merged.due_date,
        merged.solution_subtitle,
        merged.payment_status,
        merged.client_name,
        merged.client_org,
        merged.client_mobile,
        merged.client_email,
        merged.client_address,
        JSON.stringify(merged.items),
        merged.discount_type,
        merged.discount,
        merged.vat_percent,
        merged.amount_paid,
        merged.balance_due,
        JSON.stringify(merged.payments),
        merged.stock_deducted,
        merged.policy_template_id,
        JSON.stringify(merged.warranty_summary),
        JSON.stringify(merged.notes),
        merged.include_policy_page,
        merged.policy_heading,
        merged.customer_sig_note,
        merged.auth_sig_note,
        JSON.stringify(merged.product_warranty_items),
        JSON.stringify(merged.service_warranty_items),
        JSON.stringify(merged.hardware_policy_items),
        id,
      ]
    );
    if (res.rows.length === 0) return null;
    const updated = normalizeRow(res.rows[0]);
    const local = readLocalInvoices();
    writeLocalInvoices(local.map((x) => (x.id === id ? updated : x)));
    return updated;
  }

  const local = readLocalInvoices();
  writeLocalInvoices(local.map((x) => (x.id === id ? merged : x)));
  return merged;
}

export async function recordInvoicePayment(
  id: number,
  payment: Omit<InvoicePaymentRecord, "id">
): Promise<InvoiceRecord | null> {
  const existing = await getInvoiceById(id);
  if (!existing) return null;

  const entry: InvoicePaymentRecord = {
    id: `pay-${Date.now()}`,
    date: payment.date || new Date().toISOString().slice(0, 10),
    amount: Math.max(0, Number(payment.amount || 0)),
    method: payment.method || "Cash",
    reference: payment.reference || "",
    note: payment.note || "",
  };

  const payments = [...(existing.payments || []), entry];
  const fin = computeDocumentFinancials({
    items: existing.items,
    discount_type: existing.discount_type,
    discount_value: existing.discount,
    vat_percent: existing.vat_percent,
    amount_paid: payments.reduce((s, p) => s + Number(p.amount || 0), 0),
  });

  const payment_status: "unpaid" | "paid" | "partial" =
    fin.grandTotal > 0 && fin.balanceDue <= 0
      ? "paid"
      : fin.amountPaid > 0
      ? "partial"
      : "unpaid";

  return updateInvoice(id, {
    payments,
    amount_paid: fin.amountPaid,
    balance_due: fin.balanceDue,
    payment_status,
  });
}

export async function removeInvoicePayment(
  id: number,
  paymentId: string
): Promise<InvoiceRecord | null> {
  const existing = await getInvoiceById(id);
  if (!existing) return null;

  const payments = (existing.payments || []).filter((p) => p.id !== paymentId);
  const fin = computeDocumentFinancials({
    items: existing.items,
    discount_type: existing.discount_type,
    discount_value: existing.discount,
    vat_percent: existing.vat_percent,
    amount_paid: payments.reduce((s, p) => s + Number(p.amount || 0), 0),
  });

  const payment_status: "unpaid" | "paid" | "partial" =
    fin.grandTotal > 0 && fin.balanceDue <= 0 && fin.amountPaid > 0
      ? "paid"
      : fin.amountPaid > 0
      ? "partial"
      : "unpaid";

  return updateInvoice(id, {
    payments,
    amount_paid: fin.amountPaid,
    balance_due: fin.balanceDue,
    payment_status,
  });
}

export async function deductInvoiceStock(
  id: number
): Promise<{ success: boolean; invoice?: InvoiceRecord; deductedCount: number; error?: string }> {
  const existing = await getInvoiceById(id);
  if (!existing) {
    return { success: false, deductedCount: 0, error: "Invoice not found" };
  }
  if (existing.stock_deducted) {
    return {
      success: false,
      invoice: existing,
      deductedCount: 0,
      error: "Product stock has already been deducted for this invoice.",
    };
  }

  let deductedCount = 0;
  for (const item of existing.items) {
    if (item.item_type === "product" && item.product_id && item.qty > 0 && pgConnected && pool) {
      try {
        const res = await pool.query(
          "SELECT id, stock_count FROM nexsolia_products WHERE id = $1",
          [item.product_id]
        );
        if (res.rows.length > 0) {
          const curStock = Number(res.rows[0].stock_count || 0);
          const nextStock = Math.max(0, curStock - Number(item.qty));
          await updateDbProductStock(item.product_id, { stock_count: nextStock });
          deductedCount++;
        }
      } catch (err) {
        console.warn("Stock deduction item error:", err);
      }
    }
  }

  const updated = await updateInvoice(id, { stock_deducted: true });
  return { success: true, invoice: updated || existing, deductedCount };
}

export async function deleteInvoice(id: number): Promise<boolean> {
  await ensureInvoicesTable();
  if (pgConnected && pool) {
    await pool.query("DELETE FROM nexsolia_invoices WHERE id = $1", [id]);
  }
  const local = readLocalInvoices();
  writeLocalInvoices(local.filter((x) => x.id !== id));
  return true;
}
