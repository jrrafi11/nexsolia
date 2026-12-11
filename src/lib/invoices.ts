import fs from "fs";
import path from "path";
import { pool, pgConnected, ensureInit } from "./db";

export interface InvoiceLineItem {
  id: string;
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

export interface InvoiceRecord {
  id: number;
  invoice_no: string;
  invoice_date: string;
  solution_subtitle: string;
  payment_status: "unpaid" | "paid" | "partial";
  client_name: string;
  client_org: string;
  client_mobile: string;
  client_email: string;
  client_address: string;
  items: InvoiceLineItem[];
  discount: number;
  vat_percent: number;
  warranty_summary: WarrantyCoverageRow[];
  notes: string[];
  include_policy_page: boolean;
  policy_heading?: string;
  customer_sig_note?: string;
  auth_sig_note?: string;
  product_warranty_items: WarrantyPolicyBullet[];
  service_warranty_items: WarrantyPolicyBullet[];
  hardware_policy_items: WarrantyPolicyBullet[];
  created_at: string;
  updated_at: string;
}

const INVOICES_STORE_PATH = path.join(
  process.cwd(),
  "src",
  "data",
  "invoices-store.json"
);

export const DEFAULT_SEED_INVOICE: InvoiceRecord = {
  id: 1,
  invoice_no: "NXS-2026-001",
  invoice_date: "10 December 2026",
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
      name: "Tuya Wi-Fi Camera",
      description:
        "WiFi 5G/2.4GHz Indoor Video Surveillance Cam Auto Tracking PTZ Security Cameras",
      image: "/uploads/invoices/sample-tuya-camera.png",
      qty: 3,
      unit_price: 3600,
    },
    {
      id: "item-2",
      name: "Faster 64 GB Memory Card",
      description: "High speed memory card compatible with CC camera",
      image: "/uploads/invoices/sample-memory-card.png",
      qty: 2,
      unit_price: 1350,
    },
    {
      id: "item-3",
      name: "Installation & Service Charge",
      description:
        "On-site 3 camera setups, 2 cameras repositioning, pairing, configuration",
      image: "",
      qty: 1,
      unit_price: 2000,
    },
  ],
  discount: 0,
  vat_percent: 0,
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
        invoice_date TEXT NOT NULL,
        solution_subtitle TEXT DEFAULT 'Nexsolia — Security Solution',
        payment_status TEXT DEFAULT 'unpaid',
        client_name TEXT NOT NULL,
        client_org TEXT DEFAULT '',
        client_mobile TEXT DEFAULT '',
        client_email TEXT DEFAULT '',
        client_address TEXT DEFAULT '',
        items JSONB DEFAULT '[]'::jsonb,
        discount NUMERIC DEFAULT 0,
        vat_percent NUMERIC DEFAULT 0,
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
    await pool.query(`ALTER TABLE nexsolia_invoices ADD COLUMN IF NOT EXISTS policy_heading TEXT DEFAULT 'Warranty & Service Policy'`);
    await pool.query(`ALTER TABLE nexsolia_invoices ADD COLUMN IF NOT EXISTS customer_sig_note TEXT DEFAULT 'Received goods in good condition'`);
    await pool.query(`ALTER TABLE nexsolia_invoices ADD COLUMN IF NOT EXISTS auth_sig_note TEXT DEFAULT 'Smart Home Automation — Security Solution'`);

    const cntRes = await pool.query("SELECT COUNT(*) FROM nexsolia_invoices");
    if (Number(cntRes.rows[0].count) === 0) {
      const s = DEFAULT_SEED_INVOICE;
      await pool.query(
        `INSERT INTO nexsolia_invoices (
          invoice_no, invoice_date, solution_subtitle, payment_status,
          client_name, client_org, client_mobile, client_email, client_address,
          items, discount, vat_percent, warranty_summary, notes,
          include_policy_page, product_warranty_items, service_warranty_items, hardware_policy_items
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10::jsonb,$11,$12,$13::jsonb,$14::jsonb,$15,$16::jsonb,$17::jsonb,$18::jsonb)`,
        [
          s.invoice_no,
          s.invoice_date,
          s.solution_subtitle,
          s.payment_status,
          s.client_name,
          s.client_org,
          s.client_mobile,
          s.client_email,
          s.client_address,
          JSON.stringify(s.items),
          s.discount,
          s.vat_percent,
          JSON.stringify(s.warranty_summary),
          JSON.stringify(s.notes),
          s.include_policy_page,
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
      ? parsed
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
  return {
    id: Number(r.id),
    invoice_no: String(r.invoice_no || ""),
    invoice_date: String(r.invoice_date || ""),
    solution_subtitle: String(
      r.solution_subtitle || "Nexsolia — Security Solution"
    ),
    payment_status:
      r.payment_status === "paid" || r.payment_status === "partial"
        ? r.payment_status
        : "unpaid",
    client_name: String(r.client_name || ""),
    client_org: String(r.client_org || ""),
    client_mobile: String(r.client_mobile || ""),
    client_email: String(r.client_email || ""),
    client_address: String(r.client_address || ""),
    items: Array.isArray(r.items) ? r.items : [],
    discount: Number(r.discount || 0),
    vat_percent: Number(r.vat_percent || 0),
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

export async function createInvoice(
  data: Omit<InvoiceRecord, "id" | "created_at" | "updated_at">
): Promise<InvoiceRecord> {
  await ensureInvoicesTable();
  if (pgConnected && pool) {
    const res = await pool.query(
      `INSERT INTO nexsolia_invoices (
        invoice_no, invoice_date, solution_subtitle, payment_status,
        client_name, client_org, client_mobile, client_email, client_address,
        items, discount, vat_percent, warranty_summary, notes,
        include_policy_page, policy_heading, customer_sig_note, auth_sig_note,
        product_warranty_items, service_warranty_items, hardware_policy_items
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10::jsonb,$11,$12,$13::jsonb,$14::jsonb,$15,$16,$17,$18,$19::jsonb,$20::jsonb,$21::jsonb)
      RETURNING *`,
      [
        data.invoice_no,
        data.invoice_date,
        data.solution_subtitle,
        data.payment_status,
        data.client_name,
        data.client_org,
        data.client_mobile,
        data.client_email,
        data.client_address,
        JSON.stringify(data.items || []),
        Number(data.discount || 0),
        Number(data.vat_percent || 0),
        JSON.stringify(data.warranty_summary || []),
        JSON.stringify(data.notes || []),
        data.include_policy_page !== false,
        String(data.policy_heading || "Warranty & Service Policy"),
        String(data.customer_sig_note || "Received goods in good condition"),
        String(data.auth_sig_note || "Smart Home Automation — Security Solution"),
        JSON.stringify(data.product_warranty_items || []),
        JSON.stringify(data.service_warranty_items || []),
        JSON.stringify(data.hardware_policy_items || []),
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
    ...data,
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

  const merged: InvoiceRecord = {
    ...existing,
    ...data,
    id,
    updated_at: new Date().toISOString(),
  };

  if (pgConnected && pool) {
    const res = await pool.query(
      `UPDATE nexsolia_invoices SET
        invoice_no = $1,
        invoice_date = $2,
        solution_subtitle = $3,
        payment_status = $4,
        client_name = $5,
        client_org = $6,
        client_mobile = $7,
        client_email = $8,
        client_address = $9,
        items = $10::jsonb,
        discount = $11,
        vat_percent = $12,
        warranty_summary = $13::jsonb,
        notes = $14::jsonb,
        include_policy_page = $15,
        policy_heading = $16,
        customer_sig_note = $17,
        auth_sig_note = $18,
        product_warranty_items = $19::jsonb,
        service_warranty_items = $20::jsonb,
        hardware_policy_items = $21::jsonb,
        updated_at = NOW()
      WHERE id = $22
      RETURNING *`,
      [
        merged.invoice_no,
        merged.invoice_date,
        merged.solution_subtitle,
        merged.payment_status,
        merged.client_name,
        merged.client_org,
        merged.client_mobile,
        merged.client_email,
        merged.client_address,
        JSON.stringify(merged.items),
        Number(merged.discount || 0),
        Number(merged.vat_percent || 0),
        JSON.stringify(merged.warranty_summary),
        JSON.stringify(merged.notes),
        merged.include_policy_page !== false,
        String(merged.policy_heading || "Warranty & Service Policy"),
        String(merged.customer_sig_note || "Received goods in good condition"),
        String(merged.auth_sig_note || "Smart Home Automation — Security Solution"),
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

export async function deleteInvoice(id: number): Promise<boolean> {
  await ensureInvoicesTable();
  if (pgConnected && pool) {
    await pool.query("DELETE FROM nexsolia_invoices WHERE id = $1", [id]);
  }
  const local = readLocalInvoices();
  writeLocalInvoices(local.filter((x) => x.id !== id));
  return true;
}
