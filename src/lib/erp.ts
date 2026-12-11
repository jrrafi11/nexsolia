import fs from "fs";
import path from "path";
import { pool, pgConnected, ensureInit } from "./db";
import {
  type CustomerRecord,
  type ServiceRecord,
  type PolicyTemplateRecord,
  type LeadRecord,
  type LeadStage,
  type LeadActivityEntry,
  type QuotationRecord,
  type QuotationStatus,
  type ErpLineItem,
  computeDocumentFinancials,
} from "./erp-types";
import { createInvoice, getNextInvoiceNumber, listInvoices } from "./invoices";

const DATA_DIR = path.join(process.cwd(), "src", "data");
const CUSTOMERS_PATH = path.join(DATA_DIR, "erp-customers.json");
const SERVICES_PATH = path.join(DATA_DIR, "erp-services.json");
const POLICIES_PATH = path.join(DATA_DIR, "erp-policies.json");
const LEADS_PATH = path.join(DATA_DIR, "erp-leads.json");
const QUOTATIONS_PATH = path.join(DATA_DIR, "erp-quotations.json");

function readJsonStore<T>(filePath: string, seed: T[]): T[] {
  try {
    if (!fs.existsSync(filePath)) {
      fs.writeFileSync(filePath, JSON.stringify(seed, null, 2), "utf8");
      return seed;
    }
    const parsed = JSON.parse(fs.readFileSync(filePath, "utf8"));
    return Array.isArray(parsed) ? parsed : seed;
  } catch {
    return seed;
  }
}

function writeJsonStore<T>(filePath: string, data: T[]) {
  try {
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), "utf8");
  } catch (err) {
    console.warn("Failed writing local ERP store", filePath, err);
  }
}

// ==========================================
// DEFAULT SEEDS
// ==========================================
const SEED_CUSTOMERS: CustomerRecord[] = [
  {
    id: 1,
    customer_code: "CLT-001",
    name: "Symum Razu",
    organization: "Reliance Universal School",
    mobile: "01711371696",
    email: "",
    address:
      "Room No. 202 (1st Floor), Peerjangi Mazar Masjid Complex, Motijheel, Dhaka-1000",
    city: "Dhaka",
    notes: "CCTV Security Installation client — Motijheel.",
    created_at: "2026-12-10T06:00:00.000Z",
    updated_at: "2026-12-10T06:00:00.000Z",
  },
];

const SEED_SERVICES: ServiceRecord[] = [
  {
    id: 1,
    service_code: "SRV-001",
    name: "On-Site Camera Installation & Setup",
    category: "Installation",
    description:
      "On-site camera mounting, pairing, Wi-Fi setup & mobile app configuration",
    default_rate: 2000,
    unit: "flat",
    default_warranty_note: "Year 1 free on-site service warranty included",
    is_active: true,
    created_at: "2026-12-01T00:00:00.000Z",
    updated_at: "2026-12-01T00:00:00.000Z",
  },
  {
    id: 2,
    service_code: "SRV-002",
    name: "Camera Repositioning & Re-Configuration",
    category: "Repositioning",
    description:
      "Relocating existing camera point, mounting bracket adjustment & angle tuning",
    default_rate: 800,
    unit: "per_unit",
    default_warranty_note: "30-day workmanship guarantee",
    is_active: true,
    created_at: "2026-12-01T00:00:00.000Z",
    updated_at: "2026-12-01T00:00:00.000Z",
  },
  {
    id: 3,
    service_code: "SRV-003",
    name: "Smart Door Lock Installation",
    category: "Installation",
    description:
      "Precision door mortise alignment, biometric lock installation & Aqara/Tuya app pairing",
    default_rate: 2500,
    unit: "per_unit",
    default_warranty_note: "Year 1 free on-site lock calibration support",
    is_active: true,
    created_at: "2026-12-01T00:00:00.000Z",
    updated_at: "2026-12-01T00:00:00.000Z",
  },
  {
    id: 4,
    service_code: "SRV-004",
    name: "Smart Switch Retrofit Wiring & Scene Setup",
    category: "Configuration",
    description:
      "Zero wall-cutting switchboard replacement, Zigbee/Matter hub binding & automation scenes",
    default_rate: 600,
    unit: "per_point",
    default_warranty_note: "Includes scene programming & family app onboarding",
    is_active: true,
    created_at: "2026-12-01T00:00:00.000Z",
    updated_at: "2026-12-01T00:00:00.000Z",
  },
  {
    id: 5,
    service_code: "SRV-005",
    name: "Site Survey & Smart Automation Floor-Plan Audit",
    category: "Site Survey",
    description:
      "On-site engineering assessment, electrical load check & customized BDT proposal",
    default_rate: 0,
    unit: "flat",
    default_warranty_note: "Complimentary within Dhaka Metro",
    is_active: true,
    created_at: "2026-12-01T00:00:00.000Z",
    updated_at: "2026-12-01T00:00:00.000Z",
  },
  {
    id: 6,
    service_code: "SRV-006",
    name: "Annual Maintenance Contract (AMC) — Smart Support",
    category: "AMC / Support",
    description:
      "Priority remote & on-site preventive maintenance, firmware updates & health checks",
    default_rate: 12000,
    unit: "flat",
    default_warranty_note: "4-hour SLA remote / next-day on-site visit in Dhaka",
    is_active: true,
    created_at: "2026-12-01T00:00:00.000Z",
    updated_at: "2026-12-01T00:00:00.000Z",
  },
];

const SEED_POLICIES: PolicyTemplateRecord[] = [
  {
    id: 1,
    code: "POL-SEC-3Y",
    name: "Security Camera & Hardware — 3-Year Official Warranty",
    division_subtitle: "Nexsolia — Security Solution",
    applies_to: "both",
    is_default: true,
    page1_warranty_summary: [
      {
        coverage: "Cameras & Memory Cards",
        period: "Refer to the accompanying Policy Document.",
        charge: "Refer to the accompanying Policy Document.",
      },
      {
        coverage: "Installation & Service",
        period: "Refer to the accompanying Policy Document.",
        charge: "Refer to the accompanying Policy Document.",
      },
    ],
    page1_notes: [
      "Prices are per unit and exclude VAT unless stated otherwise.",
    ],
    page2_heading: "Warranty & Service Policy",
    product_warranty_items: [
      {
        title: "Tuya Wi-Fi Camera",
        text: "3 Years official warranty from the date of invoice.",
      },
      {
        title: "64 GB High-Speed Memory Card",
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
    customer_sig_note: "Received goods in good condition",
    auth_sig_note: "Smart Home Automation — Security Solution",
    created_at: "2026-12-01T00:00:00.000Z",
    updated_at: "2026-12-01T00:00:00.000Z",
  },
  {
    id: 2,
    code: "POL-HOME-3Y",
    name: "Smart Home & Lock Automation — 3-Year Replacement Policy",
    division_subtitle: "Nexsolia — Smart Home & Access Automation",
    applies_to: "both",
    is_default: false,
    page1_warranty_summary: [
      {
        coverage: "Aqara / Smart Devices Hardware",
        period: "3 Years Official Replacement Warranty",
        charge: "Free replacement for manufacturing defects",
      },
      {
        coverage: "On-Site Installation & Configuration",
        period: "1 Year Free Service SLA",
        charge: "৳0 within Year 1 (Dhaka Metro)",
      },
    ],
    page1_notes: [
      "Prices are in BDT and exclude VAT/AIT unless explicitly noted.",
      "Zero monthly cloud subscription required — all hubs run locally with Apple Home, Matter & Zigbee 3.0.",
    ],
    page2_heading: "Smart Home Hardware & Service Warranty Policy",
    product_warranty_items: [
      {
        title: "Smart Locks, Hubs, Switches & Sensors",
        text: "3 Years official warranty against internal hardware or electronics failure from the date of handover.",
      },
      {
        title: "Original Box & Serial Preservation",
        text: "Original packaging and device serial sticker must remain intact when requesting warranty replacement.",
      },
    ],
    service_warranty_items: [
      {
        title: "Year 1 Comprehensive Support",
        text: "100% free remote diagnostics, scene tuning, firmware updates, and on-site engineering fault visits.",
      },
      {
        title: "After Year 1 / Optional AMC",
        text: "Pay-per-visit engineering rate or discounted Annual Maintenance Contract (AMC) applies.",
      },
    ],
    hardware_policy_items: [
      {
        title: "Manufacturing Defects",
        text: "Internal PCB, Zigbee/Thread radio, or biometric sensor failure under normal operation is covered free of charge.",
      },
      {
        title: "Exclusions",
        text: "Damage caused by unauthorized electrician rewiring, high-voltage surge (>260V), liquid ingress, physical damage, or battery leakage is excluded.",
      },
      {
        title: "Turnaround Time",
        text: "Standard warranty diagnostic & replacement takes 7–15 working days; critical smart lock components receive priority loaner support.",
      },
      {
        title: "Original Document Required",
        text: "Present this original Invoice or digital Invoice No. for service dispatch.",
      },
    ],
    customer_sig_note: "Accepted terms & handover inspection complete",
    auth_sig_note: "Nexsolia Smart Home Engineering Division",
    created_at: "2026-12-01T00:00:00.000Z",
    updated_at: "2026-12-01T00:00:00.000Z",
  },
  {
    id: 3,
    code: "POL-BMS-SLA",
    name: "Corporate Office, BMS & VRF — Enterprise SLA Policy",
    division_subtitle: "Nexsolia — Enterprise BMS & Office Automation",
    applies_to: "quotation",
    is_default: false,
    page1_warranty_summary: [
      {
        coverage: "Enterprise Controllers & Gateways",
        period: "36 Months Manufacturer Warranty",
        charge: "Covered under Enterprise SLA",
      },
      {
        coverage: "Commissioning & AMC",
        period: "12 Months Commissioning Support",
        charge: "Included in Project Scope",
      },
    ],
    page1_notes: [
      "Payment Terms: 50% Advance with Purchase Order, 40% upon Equipment Delivery, 10% after Final UAT & Handover.",
      "Delivery Lead Time: 7–14 working days from PO & advance confirmation.",
      "Prices exclude VAT & AIT unless separately itemized.",
    ],
    page2_heading: "Enterprise SLA, Payment & Commissioning Policy",
    product_warranty_items: [
      {
        title: "Industrial Gateways, Panels & Actuators",
        text: "36 months official warranty from commissioning sign-off date.",
      },
      {
        title: "PDLC Smart Glass & Power Controllers",
        text: "24 months warranty on transformers, dimmers, and laminated privacy film.",
      },
    ],
    service_warranty_items: [
      {
        title: "Enterprise SLA Response",
        text: "4-hour remote engineering support and next-business-day on-site technician dispatch within Dhaka.",
      },
      {
        title: "Staff Training & As-Built Drawings",
        text: "Includes admin dashboard training for facility management staff and wiring documentation.",
      },
    ],
    hardware_policy_items: [
      {
        title: "Scope & Change Orders",
        text: "Any civil work, extra CAT6/power cabling beyond BOQ, or third-party VRF gateway activation will be billed via approved change order.",
      },
      {
        title: "Force Majeure & Electrical Protection",
        text: "Client premises must maintain proper earthing and surge protection on main DB boards.",
      },
      {
        title: "Confidentiality & System Security",
        text: "All local server credentials, VLAN access, and admin keys are handed over exclusively to authorized client IT leadership.",
      },
    ],
    customer_sig_note: "Authorized Client Representative / Purchase Approval",
    auth_sig_note: "Nexsolia Enterprise Automation Engineering",
    created_at: "2026-12-01T00:00:00.000Z",
    updated_at: "2026-12-01T00:00:00.000Z",
  },
];

const SEED_LEADS: LeadRecord[] = [
  {
    id: 1,
    lead_code: "LD-2026-001",
    customer_id: 1,
    name: "Symum Razu",
    organization: "Reliance Universal School",
    mobile: "01711371696",
    email: "",
    address:
      "Room No. 202 (1st Floor), Peerjangi Mazar Masjid Complex, Motijheel, Dhaka-1000",
    source: "phone",
    stage: "won",
    property_type: "School / Educational Institute",
    property_stage: "Already Finished / Lived-In",
    interested_systems: ["Indoor Wi-Fi PTZ Cameras (3x)", "On-site Setup & Repositioning"],
    estimated_budget: 15500,
    assigned_to: "Admin",
    next_followup_at: "",
    notes: "3 Tuya cameras + 2 64GB cards + setup completed. Invoice NXS-2026-001 issued.",
    activity_log: [
      {
        id: "act-1",
        type: "system",
        message: "Lead converted & invoiced as NXS-2026-001 (৳15,500).",
        by: "System",
        at: "2026-12-10T06:00:00.000Z",
      },
    ],
    quotation_id: 1,
    created_at: "2026-12-09T09:00:00.000Z",
    updated_at: "2026-12-10T06:00:00.000Z",
  },
  {
    id: 2,
    lead_code: "LD-2026-002",
    customer_id: null,
    name: "Tariqul Islam",
    organization: "Gulshan-2 Residence",
    mobile: "+8801712004455",
    email: "",
    address: "Road 71, Gulshan-2, Dhaka",
    source: "website_contact",
    stage: "site_survey",
    property_type: "Duplex Villa / Penthouse",
    property_stage: "Interior Design / False Ceiling Stage",
    interested_systems: [
      "3D Face ID Smart Door Lock",
      "Touch Panel Switches",
      "Smart Roller / Slider Curtains",
    ],
    estimated_budget: 185000,
    assigned_to: "Admin",
    next_followup_at: "2026-12-14",
    notes: "Requested Aqara Smart Lock U200, Hub M3, and Living Room Curtain Drivers.",
    activity_log: [
      {
        id: "act-2",
        type: "call",
        message: "Spoke on phone; scheduled site survey at Gulshan-2 apartment.",
        by: "Admin",
        at: "2026-12-11T10:30:00.000Z",
      },
    ],
    quotation_id: null,
    created_at: "2026-12-11T08:00:00.000Z",
    updated_at: "2026-12-11T10:30:00.000Z",
  },
];

const SEED_QUOTATIONS: QuotationRecord[] = [
  {
    id: 1,
    quote_no: "NXS-QT-2026-001",
    lead_id: 1,
    customer_id: 1,
    status: "converted",
    issue_date: "09 December 2026",
    valid_until: "24 December 2026",
    solution_subtitle: "Nexsolia — Security Solution",
    client_name: "Symum Razu",
    client_org: "Reliance Universal School",
    client_mobile: "01711371696",
    client_email: "",
    client_address:
      "Room No. 202 (1st Floor), Peerjangi Mazar Masjid Complex, Motijheel, Dhaka-1000",
    items: [
      {
        id: "qitem-1",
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
        id: "qitem-2",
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
        id: "qitem-3",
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
    discount_value: 0,
    vat_percent: 0,
    subtotal: 15500,
    grand_total: 15500,
    policy_template_id: 1,
    warranty_summary: SEED_POLICIES[0].page1_warranty_summary,
    notes: SEED_POLICIES[0].page1_notes,
    include_policy_page: true,
    policy_heading: SEED_POLICIES[0].page2_heading,
    customer_sig_note: "Proposal Approved & Purchase Confirmed",
    auth_sig_note: SEED_POLICIES[0].auth_sig_note,
    product_warranty_items: SEED_POLICIES[0].product_warranty_items,
    service_warranty_items: SEED_POLICIES[0].service_warranty_items,
    hardware_policy_items: SEED_POLICIES[0].hardware_policy_items,
    converted_invoice_id: 1,
    created_at: "2026-12-09T11:00:00.000Z",
    updated_at: "2026-12-10T06:00:00.000Z",
  },
];

// ==========================================
// TABLE INITIALIZATION & MIGRATIONS
// ==========================================
let erpTablesReady = false;

export async function ensureErpTables(): Promise<void> {
  await ensureInit();
  if (!pgConnected || !pool || erpTablesReady) return;
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS nexsolia_customers (
        id SERIAL PRIMARY KEY,
        customer_code TEXT UNIQUE NOT NULL,
        name TEXT NOT NULL,
        organization TEXT DEFAULT '',
        mobile TEXT DEFAULT '',
        email TEXT DEFAULT '',
        address TEXT DEFAULT '',
        city TEXT DEFAULT 'Dhaka',
        notes TEXT DEFAULT '',
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS nexsolia_services (
        id SERIAL PRIMARY KEY,
        service_code TEXT UNIQUE NOT NULL,
        name TEXT NOT NULL,
        category TEXT DEFAULT 'Installation',
        description TEXT DEFAULT '',
        default_rate NUMERIC(12, 2) DEFAULT 0,
        unit TEXT DEFAULT 'flat',
        default_warranty_note TEXT DEFAULT '',
        is_active BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS nexsolia_policy_templates (
        id SERIAL PRIMARY KEY,
        code TEXT UNIQUE NOT NULL,
        name TEXT NOT NULL,
        division_subtitle TEXT DEFAULT 'Nexsolia — Security Solution',
        applies_to TEXT DEFAULT 'both',
        is_default BOOLEAN DEFAULT FALSE,
        page1_warranty_summary JSONB DEFAULT '[]'::jsonb,
        page1_notes JSONB DEFAULT '[]'::jsonb,
        page2_heading TEXT DEFAULT 'Warranty & Service Policy',
        product_warranty_items JSONB DEFAULT '[]'::jsonb,
        service_warranty_items JSONB DEFAULT '[]'::jsonb,
        hardware_policy_items JSONB DEFAULT '[]'::jsonb,
        customer_sig_note TEXT DEFAULT 'Received goods in good condition',
        auth_sig_note TEXT DEFAULT 'Smart Home Automation — Security Solution',
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS nexsolia_leads (
        id SERIAL PRIMARY KEY,
        lead_code TEXT UNIQUE NOT NULL,
        customer_id INTEGER,
        name TEXT NOT NULL,
        organization TEXT DEFAULT '',
        mobile TEXT NOT NULL,
        email TEXT DEFAULT '',
        address TEXT DEFAULT '',
        source TEXT DEFAULT 'manual',
        stage TEXT DEFAULT 'new',
        property_type TEXT DEFAULT '',
        property_stage TEXT DEFAULT '',
        interested_systems JSONB DEFAULT '[]'::jsonb,
        estimated_budget NUMERIC(12, 2) DEFAULT 0,
        assigned_to TEXT DEFAULT '',
        next_followup_at TEXT DEFAULT '',
        notes TEXT DEFAULT '',
        activity_log JSONB DEFAULT '[]'::jsonb,
        quotation_id INTEGER,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS nexsolia_quotations (
        id SERIAL PRIMARY KEY,
        quote_no TEXT UNIQUE NOT NULL,
        lead_id INTEGER,
        customer_id INTEGER,
        status TEXT DEFAULT 'draft',
        issue_date TEXT NOT NULL,
        valid_until TEXT DEFAULT '',
        solution_subtitle TEXT DEFAULT 'Nexsolia — Security Solution',
        client_name TEXT NOT NULL,
        client_org TEXT DEFAULT '',
        client_mobile TEXT DEFAULT '',
        client_email TEXT DEFAULT '',
        client_address TEXT DEFAULT '',
        items JSONB DEFAULT '[]'::jsonb,
        discount_type TEXT DEFAULT 'flat',
        discount_value NUMERIC(12, 2) DEFAULT 0,
        vat_percent NUMERIC(5, 2) DEFAULT 0,
        subtotal NUMERIC(12, 2) DEFAULT 0,
        grand_total NUMERIC(12, 2) DEFAULT 0,
        policy_template_id INTEGER,
        warranty_summary JSONB DEFAULT '[]'::jsonb,
        notes JSONB DEFAULT '[]'::jsonb,
        include_policy_page BOOLEAN DEFAULT TRUE,
        policy_heading TEXT DEFAULT 'Warranty & Service Policy',
        customer_sig_note TEXT DEFAULT 'Proposal Approved',
        auth_sig_note TEXT DEFAULT 'Smart Home Automation — Security Solution',
        product_warranty_items JSONB DEFAULT '[]'::jsonb,
        service_warranty_items JSONB DEFAULT '[]'::jsonb,
        hardware_policy_items JSONB DEFAULT '[]'::jsonb,
        converted_invoice_id INTEGER,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );
    `);

    // Seed Customers
    if (Number((await pool.query("SELECT COUNT(*) FROM nexsolia_customers")).rows[0].count) === 0) {
      for (const c of SEED_CUSTOMERS) {
        await pool.query(
          `INSERT INTO nexsolia_customers (customer_code, name, organization, mobile, email, address, city, notes)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
           ON CONFLICT DO NOTHING`,
          [c.customer_code, c.name, c.organization, c.mobile, c.email, c.address, c.city, c.notes]
        );
      }
    }

    // Seed Services
    if (Number((await pool.query("SELECT COUNT(*) FROM nexsolia_services")).rows[0].count) === 0) {
      for (const s of SEED_SERVICES) {
        await pool.query(
          `INSERT INTO nexsolia_services (service_code, name, category, description, default_rate, unit, default_warranty_note, is_active)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
           ON CONFLICT DO NOTHING`,
          [s.service_code, s.name, s.category, s.description, s.default_rate, s.unit, s.default_warranty_note, s.is_active]
        );
      }
    }

    // Seed Policy Templates
    if (Number((await pool.query("SELECT COUNT(*) FROM nexsolia_policy_templates")).rows[0].count) === 0) {
      for (const p of SEED_POLICIES) {
        await pool.query(
          `INSERT INTO nexsolia_policy_templates (
            code, name, division_subtitle, applies_to, is_default,
            page1_warranty_summary, page1_notes, page2_heading,
            product_warranty_items, service_warranty_items, hardware_policy_items,
            customer_sig_note, auth_sig_note
          ) VALUES ($1,$2,$3,$4,$5,$6::jsonb,$7::jsonb,$8,$9::jsonb,$10::jsonb,$11::jsonb,$12,$13)
          ON CONFLICT DO NOTHING`,
          [
            p.code,
            p.name,
            p.division_subtitle,
            p.applies_to,
            p.is_default,
            JSON.stringify(p.page1_warranty_summary),
            JSON.stringify(p.page1_notes),
            p.page2_heading,
            JSON.stringify(p.product_warranty_items),
            JSON.stringify(p.service_warranty_items),
            JSON.stringify(p.hardware_policy_items),
            p.customer_sig_note,
            p.auth_sig_note,
          ]
        );
      }
    }

    // Seed Leads
    if (Number((await pool.query("SELECT COUNT(*) FROM nexsolia_leads")).rows[0].count) === 0) {
      for (const l of SEED_LEADS) {
        await pool.query(
          `INSERT INTO nexsolia_leads (
            lead_code, customer_id, name, organization, mobile, email, address,
            source, stage, property_type, property_stage, interested_systems,
            estimated_budget, assigned_to, next_followup_at, notes, activity_log, quotation_id
          ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12::jsonb,$13,$14,$15,$16,$17::jsonb,$18)
          ON CONFLICT DO NOTHING`,
          [
            l.lead_code,
            l.customer_id,
            l.name,
            l.organization,
            l.mobile,
            l.email,
            l.address,
            l.source,
            l.stage,
            l.property_type,
            l.property_stage,
            JSON.stringify(l.interested_systems),
            l.estimated_budget,
            l.assigned_to,
            l.next_followup_at,
            l.notes,
            JSON.stringify(l.activity_log),
            l.quotation_id,
          ]
        );
      }
    }

    // Seed Quotations
    if (Number((await pool.query("SELECT COUNT(*) FROM nexsolia_quotations")).rows[0].count) === 0) {
      for (const q of SEED_QUOTATIONS) {
        await pool.query(
          `INSERT INTO nexsolia_quotations (
            quote_no, lead_id, customer_id, status, issue_date, valid_until, solution_subtitle,
            client_name, client_org, client_mobile, client_email, client_address,
            items, discount_type, discount_value, vat_percent, subtotal, grand_total,
            policy_template_id, warranty_summary, notes, include_policy_page,
            policy_heading, customer_sig_note, auth_sig_note,
            product_warranty_items, service_warranty_items, hardware_policy_items, converted_invoice_id
          ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13::jsonb,$14,$15,$16,$17,$18,$19,$20::jsonb,$21::jsonb,$22,$23,$24,$25,$26::jsonb,$27::jsonb,$28::jsonb,$29)
          ON CONFLICT DO NOTHING`,
          [
            q.quote_no,
            q.lead_id,
            q.customer_id,
            q.status,
            q.issue_date,
            q.valid_until,
            q.solution_subtitle,
            q.client_name,
            q.client_org,
            q.client_mobile,
            q.client_email,
            q.client_address,
            JSON.stringify(q.items),
            q.discount_type,
            q.discount_value,
            q.vat_percent,
            q.subtotal,
            q.grand_total,
            q.policy_template_id,
            JSON.stringify(q.warranty_summary),
            JSON.stringify(q.notes),
            q.include_policy_page,
            q.policy_heading,
            q.customer_sig_note,
            q.auth_sig_note,
            JSON.stringify(q.product_warranty_items),
            JSON.stringify(q.service_warranty_items),
            JSON.stringify(q.hardware_policy_items),
            q.converted_invoice_id,
          ]
        );
      }
    }

    erpTablesReady = true;
  } catch (err) {
    console.warn("ensureErpTables failed, using local fallback:", err);
  }
}

// ==========================================
// 1. CUSTOMERS CRUD
// ==========================================
function normCustomer(r: any): CustomerRecord {
  return {
    id: Number(r.id),
    customer_code: String(r.customer_code || ""),
    name: String(r.name || ""),
    organization: String(r.organization || ""),
    mobile: String(r.mobile || ""),
    email: String(r.email || ""),
    address: String(r.address || ""),
    city: String(r.city || "Dhaka"),
    notes: String(r.notes || ""),
    created_at: r.created_at ? new Date(r.created_at).toISOString() : new Date().toISOString(),
    updated_at: r.updated_at ? new Date(r.updated_at).toISOString() : new Date().toISOString(),
  };
}

export async function listCustomers(search?: string): Promise<CustomerRecord[]> {
  await ensureErpTables();
  let rows: CustomerRecord[] = [];
  if (pgConnected && pool) {
    try {
      const res = await pool.query("SELECT * FROM nexsolia_customers ORDER BY id DESC");
      rows = res.rows.map(normCustomer);
    } catch (err) {
      console.warn("PG listCustomers error:", err);
      rows = readJsonStore(CUSTOMERS_PATH, SEED_CUSTOMERS);
    }
  } else {
    rows = readJsonStore(CUSTOMERS_PATH, SEED_CUSTOMERS);
  }

  if (search && search.trim()) {
    const q = search.toLowerCase().trim();
    rows = rows.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.organization.toLowerCase().includes(q) ||
        c.mobile.toLowerCase().includes(q) ||
        c.customer_code.toLowerCase().includes(q)
    );
  }
  return rows.sort((a, b) => b.id - a.id);
}

export async function getCustomerById(id: number): Promise<CustomerRecord | null> {
  await ensureErpTables();
  if (pgConnected && pool) {
    try {
      const res = await pool.query("SELECT * FROM nexsolia_customers WHERE id = $1", [id]);
      if (res.rows.length > 0) return normCustomer(res.rows[0]);
      return null;
    } catch {}
  }
  return readJsonStore(CUSTOMERS_PATH, SEED_CUSTOMERS).find((c) => c.id === id) || null;
}

export async function createCustomer(
  data: Partial<Omit<CustomerRecord, "id" | "created_at" | "updated_at">> & { name: string }
): Promise<CustomerRecord> {
  await ensureErpTables();
  const existing = await listCustomers();
  const maxNum = existing.reduce((m, c) => {
    const match = c.customer_code.match(/(\d+)$/);
    return match ? Math.max(m, Number(match[1])) : m;
  }, 0);
  const code = data.customer_code?.trim() || `CLT-${String(maxNum + 1).padStart(3, "0")}`;

  if (pgConnected && pool) {
    const res = await pool.query(
      `INSERT INTO nexsolia_customers (customer_code, name, organization, mobile, email, address, city, notes)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
      [
        code,
        data.name.trim(),
        String(data.organization || "").trim(),
        String(data.mobile || "").trim(),
        String(data.email || "").trim(),
        String(data.address || "").trim(),
        String(data.city || "Dhaka").trim(),
        String(data.notes || "").trim(),
      ]
    );
    const created = normCustomer(res.rows[0]);
    const local = readJsonStore(CUSTOMERS_PATH, SEED_CUSTOMERS);
    writeJsonStore(CUSTOMERS_PATH, [created, ...local.filter((x) => x.id !== created.id)]);
    return created;
  }

  const local = readJsonStore(CUSTOMERS_PATH, SEED_CUSTOMERS);
  const nextId = local.reduce((m, x) => Math.max(m, x.id), 0) + 1;
  const now = new Date().toISOString();
  const created: CustomerRecord = {
    id: nextId,
    customer_code: code,
    name: data.name.trim(),
    organization: String(data.organization || ""),
    mobile: String(data.mobile || ""),
    email: String(data.email || ""),
    address: String(data.address || ""),
    city: String(data.city || "Dhaka"),
    notes: String(data.notes || ""),
    created_at: now,
    updated_at: now,
  };
  writeJsonStore(CUSTOMERS_PATH, [created, ...local]);
  return created;
}

export async function updateCustomer(
  id: number,
  data: Partial<Omit<CustomerRecord, "id" | "created_at" | "updated_at">>
): Promise<CustomerRecord | null> {
  await ensureErpTables();
  const existing = await getCustomerById(id);
  if (!existing) return null;
  const merged = { ...existing, ...data, id, updated_at: new Date().toISOString() };

  if (pgConnected && pool) {
    const res = await pool.query(
      `UPDATE nexsolia_customers SET
        name=$1, organization=$2, mobile=$3, email=$4, address=$5, city=$6, notes=$7, updated_at=NOW()
       WHERE id=$8 RETURNING *`,
      [merged.name, merged.organization, merged.mobile, merged.email, merged.address, merged.city, merged.notes, id]
    );
    if (res.rows.length > 0) {
      const updated = normCustomer(res.rows[0]);
      const local = readJsonStore(CUSTOMERS_PATH, SEED_CUSTOMERS);
      writeJsonStore(CUSTOMERS_PATH, local.map((x) => (x.id === id ? updated : x)));
      return updated;
    }
  }
  const local = readJsonStore(CUSTOMERS_PATH, SEED_CUSTOMERS);
  writeJsonStore(CUSTOMERS_PATH, local.map((x) => (x.id === id ? merged : x)));
  return merged;
}

export async function deleteCustomer(id: number): Promise<boolean> {
  await ensureErpTables();
  if (pgConnected && pool) {
    await pool.query("DELETE FROM nexsolia_customers WHERE id = $1", [id]);
  }
  const local = readJsonStore(CUSTOMERS_PATH, SEED_CUSTOMERS);
  writeJsonStore(CUSTOMERS_PATH, local.filter((x) => x.id !== id));
  return true;
}

export async function findOrCreateCustomer(input: {
  name: string;
  organization?: string;
  mobile?: string;
  email?: string;
  address?: string;
}): Promise<CustomerRecord> {
  const all = await listCustomers();
  const cleanMob = (input.mobile || "").replace(/\D/g, "");
  if (cleanMob.length >= 6) {
    const byMobile = all.find((c) => c.mobile.replace(/\D/g, "") === cleanMob);
    if (byMobile) return byMobile;
  }
  return createCustomer({
    name: input.name,
    organization: input.organization || "",
    mobile: input.mobile || "",
    email: input.email || "",
    address: input.address || "",
    city: "Dhaka",
    notes: "",
  });
}

// ==========================================
// 2. SERVICES CATALOG CRUD
// ==========================================
function normService(r: any): ServiceRecord {
  return {
    id: Number(r.id),
    service_code: String(r.service_code || ""),
    name: String(r.name || ""),
    category: String(r.category || "Installation"),
    description: String(r.description || ""),
    default_rate: Number(r.default_rate || 0),
    unit: String(r.unit || "flat"),
    default_warranty_note: String(r.default_warranty_note || ""),
    is_active: r.is_active !== false,
    created_at: r.created_at ? new Date(r.created_at).toISOString() : new Date().toISOString(),
    updated_at: r.updated_at ? new Date(r.updated_at).toISOString() : new Date().toISOString(),
  };
}

export async function listServices(activeOnly = false): Promise<ServiceRecord[]> {
  await ensureErpTables();
  let rows: ServiceRecord[] = [];
  if (pgConnected && pool) {
    try {
      const res = await pool.query("SELECT * FROM nexsolia_services ORDER BY id ASC");
      rows = res.rows.map(normService);
    } catch {
      rows = readJsonStore(SERVICES_PATH, SEED_SERVICES);
    }
  } else {
    rows = readJsonStore(SERVICES_PATH, SEED_SERVICES);
  }
  return activeOnly ? rows.filter((s) => s.is_active) : rows;
}

export async function createService(
  data: Partial<Omit<ServiceRecord, "id" | "created_at" | "updated_at">> & { name: string }
): Promise<ServiceRecord> {
  await ensureErpTables();
  const existing = await listServices();
  const maxNum = existing.reduce((m, s) => {
    const match = s.service_code.match(/(\d+)$/);
    return match ? Math.max(m, Number(match[1])) : m;
  }, 0);
  const code = data.service_code?.trim() || `SRV-${String(maxNum + 1).padStart(3, "0")}`;

  if (pgConnected && pool) {
    const res = await pool.query(
      `INSERT INTO nexsolia_services (service_code, name, category, description, default_rate, unit, default_warranty_note, is_active)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
      [
        code,
        data.name.trim(),
        String(data.category || "Installation"),
        String(data.description || ""),
        Number(data.default_rate || 0),
        String(data.unit || "flat"),
        String(data.default_warranty_note || ""),
        data.is_active !== false,
      ]
    );
    const created = normService(res.rows[0]);
    const local = readJsonStore(SERVICES_PATH, SEED_SERVICES);
    writeJsonStore(SERVICES_PATH, [...local.filter((x) => x.id !== created.id), created]);
    return created;
  }

  const local = readJsonStore(SERVICES_PATH, SEED_SERVICES);
  const nextId = local.reduce((m, x) => Math.max(m, x.id), 0) + 1;
  const now = new Date().toISOString();
  const created: ServiceRecord = {
    id: nextId,
    service_code: code,
    name: data.name.trim(),
    category: String(data.category || "Installation"),
    description: String(data.description || ""),
    default_rate: Number(data.default_rate || 0),
    unit: String(data.unit || "flat"),
    default_warranty_note: String(data.default_warranty_note || ""),
    is_active: data.is_active !== false,
    created_at: now,
    updated_at: now,
  };
  writeJsonStore(SERVICES_PATH, [...local, created]);
  return created;
}

export async function updateService(
  id: number,
  data: Partial<Omit<ServiceRecord, "id" | "created_at" | "updated_at">>
): Promise<ServiceRecord | null> {
  await ensureErpTables();
  const list = await listServices();
  const existing = list.find((s) => s.id === id);
  if (!existing) return null;
  const merged = { ...existing, ...data, id, updated_at: new Date().toISOString() };

  if (pgConnected && pool) {
    const res = await pool.query(
      `UPDATE nexsolia_services SET
        service_code=$1, name=$2, category=$3, description=$4, default_rate=$5,
        unit=$6, default_warranty_note=$7, is_active=$8, updated_at=NOW()
       WHERE id=$9 RETURNING *`,
      [
        merged.service_code,
        merged.name,
        merged.category,
        merged.description,
        Number(merged.default_rate || 0),
        merged.unit,
        merged.default_warranty_note,
        merged.is_active,
        id,
      ]
    );
    if (res.rows.length > 0) {
      const updated = normService(res.rows[0]);
      const local = readJsonStore(SERVICES_PATH, SEED_SERVICES);
      writeJsonStore(SERVICES_PATH, local.map((x) => (x.id === id ? updated : x)));
      return updated;
    }
  }
  const local = readJsonStore(SERVICES_PATH, SEED_SERVICES);
  writeJsonStore(SERVICES_PATH, local.map((x) => (x.id === id ? merged : x)));
  return merged;
}

export async function deleteService(id: number): Promise<boolean> {
  await ensureErpTables();
  if (pgConnected && pool) {
    await pool.query("DELETE FROM nexsolia_services WHERE id = $1", [id]);
  }
  const local = readJsonStore(SERVICES_PATH, SEED_SERVICES);
  writeJsonStore(SERVICES_PATH, local.filter((x) => x.id !== id));
  return true;
}

// ==========================================
// 3. DEFAULT POLICY TEMPLATES CRUD
// ==========================================
function normPolicy(r: any): PolicyTemplateRecord {
  return {
    id: Number(r.id),
    code: String(r.code || ""),
    name: String(r.name || ""),
    division_subtitle: String(r.division_subtitle || "Nexsolia — Security Solution"),
    applies_to: r.applies_to === "quotation" || r.applies_to === "invoice" ? r.applies_to : "both",
    is_default: Boolean(r.is_default),
    page1_warranty_summary: Array.isArray(r.page1_warranty_summary) ? r.page1_warranty_summary : [],
    page1_notes: Array.isArray(r.page1_notes) ? r.page1_notes : [],
    page2_heading: String(r.page2_heading || "Warranty & Service Policy"),
    product_warranty_items: Array.isArray(r.product_warranty_items) ? r.product_warranty_items : [],
    service_warranty_items: Array.isArray(r.service_warranty_items) ? r.service_warranty_items : [],
    hardware_policy_items: Array.isArray(r.hardware_policy_items) ? r.hardware_policy_items : [],
    customer_sig_note: String(r.customer_sig_note || "Received goods in good condition"),
    auth_sig_note: String(r.auth_sig_note || "Smart Home Automation — Security Solution"),
    created_at: r.created_at ? new Date(r.created_at).toISOString() : new Date().toISOString(),
    updated_at: r.updated_at ? new Date(r.updated_at).toISOString() : new Date().toISOString(),
  };
}

export async function listPolicyTemplates(): Promise<PolicyTemplateRecord[]> {
  await ensureErpTables();
  if (pgConnected && pool) {
    try {
      const res = await pool.query(
        "SELECT * FROM nexsolia_policy_templates ORDER BY is_default DESC, id ASC"
      );
      return res.rows.map(normPolicy);
    } catch {
      return readJsonStore(POLICIES_PATH, SEED_POLICIES);
    }
  }
  return readJsonStore(POLICIES_PATH, SEED_POLICIES);
}

export async function getPolicyTemplateById(id: number): Promise<PolicyTemplateRecord | null> {
  const list = await listPolicyTemplates();
  return list.find((p) => p.id === id) || null;
}

export async function createPolicyTemplate(
  data: Partial<Omit<PolicyTemplateRecord, "id" | "created_at" | "updated_at">> & { name: string }
): Promise<PolicyTemplateRecord> {
  await ensureErpTables();
  const existing = await listPolicyTemplates();
  const code = data.code?.trim() || `POL-${String(existing.length + 1).padStart(3, "0")}`;

  if (pgConnected && pool) {
    if (data.is_default) {
      await pool.query("UPDATE nexsolia_policy_templates SET is_default = FALSE");
    }
    const res = await pool.query(
      `INSERT INTO nexsolia_policy_templates (
        code, name, division_subtitle, applies_to, is_default,
        page1_warranty_summary, page1_notes, page2_heading,
        product_warranty_items, service_warranty_items, hardware_policy_items,
        customer_sig_note, auth_sig_note
      ) VALUES ($1,$2,$3,$4,$5,$6::jsonb,$7::jsonb,$8,$9::jsonb,$10::jsonb,$11::jsonb,$12,$13) RETURNING *`,
      [
        code,
        data.name.trim(),
        String(data.division_subtitle || "Nexsolia — Security Solution"),
        data.applies_to || "both",
        Boolean(data.is_default),
        JSON.stringify(data.page1_warranty_summary || []),
        JSON.stringify(data.page1_notes || []),
        String(data.page2_heading || "Warranty & Service Policy"),
        JSON.stringify(data.product_warranty_items || []),
        JSON.stringify(data.service_warranty_items || []),
        JSON.stringify(data.hardware_policy_items || []),
        String(data.customer_sig_note || "Received goods in good condition"),
        String(data.auth_sig_note || "Smart Home Automation — Security Solution"),
      ]
    );
    const created = normPolicy(res.rows[0]);
    const local = readJsonStore(POLICIES_PATH, SEED_POLICIES).map((p) =>
      created.is_default ? { ...p, is_default: false } : p
    );
    writeJsonStore(POLICIES_PATH, [...local, created]);
    return created;
  }

  const local = readJsonStore(POLICIES_PATH, SEED_POLICIES).map((p) =>
    data.is_default ? { ...p, is_default: false } : p
  );
  const nextId = local.reduce((m, x) => Math.max(m, x.id), 0) + 1;
  const now = new Date().toISOString();
  const created = normPolicy({ ...data, id: nextId, code, created_at: now, updated_at: now });
  writeJsonStore(POLICIES_PATH, [...local, created]);
  return created;
}

export async function updatePolicyTemplate(
  id: number,
  data: Partial<Omit<PolicyTemplateRecord, "id" | "created_at" | "updated_at">>
): Promise<PolicyTemplateRecord | null> {
  await ensureErpTables();
  const existing = await getPolicyTemplateById(id);
  if (!existing) return null;
  const merged = normPolicy({ ...existing, ...data, id, updated_at: new Date().toISOString() });

  if (pgConnected && pool) {
    if (merged.is_default) {
      await pool.query("UPDATE nexsolia_policy_templates SET is_default = FALSE WHERE id <> $1", [id]);
    }
    const res = await pool.query(
      `UPDATE nexsolia_policy_templates SET
        code=$1, name=$2, division_subtitle=$3, applies_to=$4, is_default=$5,
        page1_warranty_summary=$6::jsonb, page1_notes=$7::jsonb, page2_heading=$8,
        product_warranty_items=$9::jsonb, service_warranty_items=$10::jsonb,
        hardware_policy_items=$11::jsonb, customer_sig_note=$12, auth_sig_note=$13, updated_at=NOW()
       WHERE id=$14 RETURNING *`,
      [
        merged.code,
        merged.name,
        merged.division_subtitle,
        merged.applies_to,
        merged.is_default,
        JSON.stringify(merged.page1_warranty_summary),
        JSON.stringify(merged.page1_notes),
        merged.page2_heading,
        JSON.stringify(merged.product_warranty_items),
        JSON.stringify(merged.service_warranty_items),
        JSON.stringify(merged.hardware_policy_items),
        merged.customer_sig_note,
        merged.auth_sig_note,
        id,
      ]
    );
    if (res.rows.length > 0) {
      const updated = normPolicy(res.rows[0]);
      const local = readJsonStore(POLICIES_PATH, SEED_POLICIES).map((x) =>
        x.id === id ? updated : updated.is_default ? { ...x, is_default: false } : x
      );
      writeJsonStore(POLICIES_PATH, local);
      return updated;
    }
  }
  const local = readJsonStore(POLICIES_PATH, SEED_POLICIES).map((x) =>
    x.id === id ? merged : merged.is_default ? { ...x, is_default: false } : x
  );
  writeJsonStore(POLICIES_PATH, local);
  return merged;
}

export async function deletePolicyTemplate(id: number): Promise<boolean> {
  await ensureErpTables();
  if (pgConnected && pool) {
    await pool.query("DELETE FROM nexsolia_policy_templates WHERE id = $1", [id]);
  }
  const local = readJsonStore(POLICIES_PATH, SEED_POLICIES);
  writeJsonStore(POLICIES_PATH, local.filter((x) => x.id !== id));
  return true;
}

// ==========================================
// 4. CRM LEADS CRUD
// ==========================================
const VALID_LEAD_STAGES: LeadStage[] = [
  "new",
  "contacted",
  "site_survey",
  "proposal_sent",
  "negotiation",
  "won",
  "lost",
];

function normLead(r: any): LeadRecord {
  const stage: LeadStage = VALID_LEAD_STAGES.includes(r.stage) ? r.stage : "new";
  return {
    id: Number(r.id),
    lead_code: String(r.lead_code || ""),
    customer_id: r.customer_id ? Number(r.customer_id) : null,
    name: String(r.name || ""),
    organization: String(r.organization || ""),
    mobile: String(r.mobile || ""),
    email: String(r.email || ""),
    address: String(r.address || ""),
    source: String(r.source || "manual"),
    stage,
    property_type: String(r.property_type || ""),
    property_stage: String(r.property_stage || ""),
    interested_systems: Array.isArray(r.interested_systems) ? r.interested_systems : [],
    estimated_budget: Number(r.estimated_budget || 0),
    assigned_to: String(r.assigned_to || ""),
    next_followup_at: String(r.next_followup_at || ""),
    notes: String(r.notes || ""),
    activity_log: Array.isArray(r.activity_log) ? r.activity_log : [],
    quotation_id: r.quotation_id ? Number(r.quotation_id) : null,
    created_at: r.created_at ? new Date(r.created_at).toISOString() : new Date().toISOString(),
    updated_at: r.updated_at ? new Date(r.updated_at).toISOString() : new Date().toISOString(),
  };
}

export async function listLeads(): Promise<LeadRecord[]> {
  await ensureErpTables();
  if (pgConnected && pool) {
    try {
      const res = await pool.query("SELECT * FROM nexsolia_leads ORDER BY id DESC");
      return res.rows.map(normLead);
    } catch {
      return readJsonStore(LEADS_PATH, SEED_LEADS).sort((a, b) => b.id - a.id);
    }
  }
  return readJsonStore(LEADS_PATH, SEED_LEADS).sort((a, b) => b.id - a.id);
}

export async function getLeadById(id: number): Promise<LeadRecord | null> {
  await ensureErpTables();
  if (pgConnected && pool) {
    try {
      const res = await pool.query("SELECT * FROM nexsolia_leads WHERE id = $1", [id]);
      if (res.rows.length > 0) return normLead(res.rows[0]);
      return null;
    } catch {}
  }
  return readJsonStore(LEADS_PATH, SEED_LEADS).find((l) => l.id === id) || null;
}

export async function createLead(
  data: Partial<Omit<LeadRecord, "id" | "created_at" | "updated_at">> & {
    name: string;
    mobile: string;
  }
): Promise<LeadRecord> {
  await ensureErpTables();
  const existing = await listLeads();
  const year = new Date().getFullYear();
  const maxSeq = existing.reduce((m, l) => {
    const match = l.lead_code.match(/(\d+)$/);
    return match ? Math.max(m, Number(match[1])) : m;
  }, 0);
  const leadCode = data.lead_code?.trim() || `LD-${year}-${String(maxSeq + 1).padStart(3, "0")}`;

  // Auto-link or create Client record when lead arrives
  let customerId = data.customer_id || null;
  if (!customerId && data.name) {
    try {
      const cust = await findOrCreateCustomer({
        name: data.name,
        organization: data.organization || "",
        mobile: data.mobile,
        email: data.email || "",
        address: data.address || "",
      });
      customerId = cust.id;
    } catch {}
  }

  const initLog: LeadActivityEntry[] =
    Array.isArray(data.activity_log) && data.activity_log.length > 0
      ? data.activity_log
      : [
          {
            id: `act-${Date.now()}`,
            type: "system",
            message: `Lead created via ${(data.source || "manual").replace("_", " ")}`,
            by: data.assigned_to || "System",
            at: new Date().toISOString(),
          },
        ];

  if (pgConnected && pool) {
    const res = await pool.query(
      `INSERT INTO nexsolia_leads (
        lead_code, customer_id, name, organization, mobile, email, address,
        source, stage, property_type, property_stage, interested_systems,
        estimated_budget, assigned_to, next_followup_at, notes, activity_log, quotation_id
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12::jsonb,$13,$14,$15,$16,$17::jsonb,$18) RETURNING *`,
      [
        leadCode,
        customerId,
        data.name.trim(),
        String(data.organization || "").trim(),
        data.mobile.trim(),
        String(data.email || "").trim(),
        String(data.address || "").trim(),
        String(data.source || "manual"),
        VALID_LEAD_STAGES.includes(data.stage as LeadStage) ? data.stage : "new",
        String(data.property_type || ""),
        String(data.property_stage || ""),
        JSON.stringify(data.interested_systems || []),
        Number(data.estimated_budget || 0),
        String(data.assigned_to || ""),
        String(data.next_followup_at || ""),
        String(data.notes || ""),
        JSON.stringify(initLog),
        data.quotation_id || null,
      ]
    );
    const created = normLead(res.rows[0]);
    const local = readJsonStore(LEADS_PATH, SEED_LEADS);
    writeJsonStore(LEADS_PATH, [created, ...local.filter((x) => x.id !== created.id)]);
    return created;
  }

  const local = readJsonStore(LEADS_PATH, SEED_LEADS);
  const nextId = local.reduce((m, x) => Math.max(m, x.id), 0) + 1;
  const now = new Date().toISOString();
  const created = normLead({
    ...data,
    id: nextId,
    lead_code: leadCode,
    customer_id: customerId,
    activity_log: initLog,
    created_at: now,
    updated_at: now,
  });
  writeJsonStore(LEADS_PATH, [created, ...local]);
  return created;
}

export async function updateLead(
  id: number,
  data: Partial<Omit<LeadRecord, "id" | "created_at" | "updated_at">>
): Promise<LeadRecord | null> {
  await ensureErpTables();
  const existing = await getLeadById(id);
  if (!existing) return null;

  let nextLog = data.activity_log ?? existing.activity_log;
  if (data.stage && data.stage !== existing.stage && !data.activity_log) {
    nextLog = [
      {
        id: `act-${Date.now()}`,
        type: "stage_change",
        message: `Stage moved from "${existing.stage}" to "${data.stage}"`,
        by: "Admin",
        at: new Date().toISOString(),
      },
      ...(existing.activity_log || []),
    ];
  }

  const merged = normLead({
    ...existing,
    ...data,
    activity_log: nextLog,
    id,
    updated_at: new Date().toISOString(),
  });

  if (pgConnected && pool) {
    const res = await pool.query(
      `UPDATE nexsolia_leads SET
        customer_id=$1, name=$2, organization=$3, mobile=$4, email=$5, address=$6,
        source=$7, stage=$8, property_type=$9, property_stage=$10, interested_systems=$11::jsonb,
        estimated_budget=$12, assigned_to=$13, next_followup_at=$14, notes=$15,
        activity_log=$16::jsonb, quotation_id=$17, updated_at=NOW()
       WHERE id=$18 RETURNING *`,
      [
        merged.customer_id,
        merged.name,
        merged.organization,
        merged.mobile,
        merged.email,
        merged.address,
        merged.source,
        merged.stage,
        merged.property_type,
        merged.property_stage,
        JSON.stringify(merged.interested_systems),
        merged.estimated_budget,
        merged.assigned_to,
        merged.next_followup_at,
        merged.notes,
        JSON.stringify(merged.activity_log),
        merged.quotation_id,
        id,
      ]
    );
    if (res.rows.length > 0) {
      const updated = normLead(res.rows[0]);
      const local = readJsonStore(LEADS_PATH, SEED_LEADS);
      writeJsonStore(LEADS_PATH, local.map((x) => (x.id === id ? updated : x)));
      return updated;
    }
  }
  const local = readJsonStore(LEADS_PATH, SEED_LEADS);
  writeJsonStore(LEADS_PATH, local.map((x) => (x.id === id ? merged : x)));
  return merged;
}

export async function deleteLead(id: number): Promise<boolean> {
  await ensureErpTables();
  if (pgConnected && pool) {
    await pool.query("DELETE FROM nexsolia_leads WHERE id = $1", [id]);
  }
  const local = readJsonStore(LEADS_PATH, SEED_LEADS);
  writeJsonStore(LEADS_PATH, local.filter((x) => x.id !== id));
  return true;
}

// ==========================================
// 5. QUOTATIONS ENGINE CRUD & CONVERSION
// ==========================================
const VALID_QUOTATION_STATUSES: QuotationStatus[] = [
  "draft",
  "sent",
  "revised",
  "accepted",
  "rejected",
  "expired",
  "converted",
];

function normQuotation(r: any): QuotationRecord {
  const items: ErpLineItem[] = Array.isArray(r.items) ? r.items : [];
  const discountType = r.discount_type === "percent" ? "percent" : "flat";
  const discountValue = Number(r.discount_value || 0);
  const vatPercent = Number(r.vat_percent || 0);
  const fin = computeDocumentFinancials({
    items,
    discount_type: discountType,
    discount_value: discountValue,
    vat_percent: vatPercent,
  });

  const status: QuotationStatus = VALID_QUOTATION_STATUSES.includes(r.status)
    ? r.status
    : "draft";

  return {
    id: Number(r.id),
    quote_no: String(r.quote_no || ""),
    lead_id: r.lead_id ? Number(r.lead_id) : null,
    customer_id: r.customer_id ? Number(r.customer_id) : null,
    status,
    issue_date: String(r.issue_date || ""),
    valid_until: String(r.valid_until || ""),
    solution_subtitle: String(
      r.solution_subtitle || "Nexsolia — Security Solution"
    ),
    client_name: String(r.client_name || ""),
    client_org: String(r.client_org || ""),
    client_mobile: String(r.client_mobile || ""),
    client_email: String(r.client_email || ""),
    client_address: String(r.client_address || ""),
    items,
    discount_type: discountType,
    discount_value: discountValue,
    vat_percent: vatPercent,
    subtotal: fin.subtotal,
    grand_total: fin.grandTotal,
    policy_template_id: r.policy_template_id
      ? Number(r.policy_template_id)
      : null,
    warranty_summary: Array.isArray(r.warranty_summary)
      ? r.warranty_summary
      : [],
    notes: Array.isArray(r.notes) ? r.notes : [],
    include_policy_page: r.include_policy_page !== false,
    policy_heading: String(r.policy_heading || "Warranty & Service Policy"),
    customer_sig_note: String(r.customer_sig_note || "Proposal Approved"),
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
    converted_invoice_id: r.converted_invoice_id
      ? Number(r.converted_invoice_id)
      : null,
    created_at: r.created_at ? new Date(r.created_at).toISOString() : new Date().toISOString(),
    updated_at: r.updated_at ? new Date(r.updated_at).toISOString() : new Date().toISOString(),
  };
}

export async function listQuotations(): Promise<QuotationRecord[]> {
  await ensureErpTables();
  if (pgConnected && pool) {
    try {
      const res = await pool.query("SELECT * FROM nexsolia_quotations ORDER BY id DESC");
      return res.rows.map(normQuotation);
    } catch {
      return readJsonStore(QUOTATIONS_PATH, SEED_QUOTATIONS).sort((a, b) => b.id - a.id);
    }
  }
  return readJsonStore(QUOTATIONS_PATH, SEED_QUOTATIONS).sort((a, b) => b.id - a.id);
}

export async function getQuotationById(id: number): Promise<QuotationRecord | null> {
  await ensureErpTables();
  if (pgConnected && pool) {
    try {
      const res = await pool.query("SELECT * FROM nexsolia_quotations WHERE id = $1", [id]);
      if (res.rows.length > 0) return normQuotation(res.rows[0]);
      return null;
    } catch {}
  }
  return readJsonStore(QUOTATIONS_PATH, SEED_QUOTATIONS).find((q) => q.id === id) || null;
}

export async function getNextQuotationNumber(): Promise<string> {
  const existing = await listQuotations();
  const year = new Date().getFullYear();
  let maxSeq = 0;
  for (const q of existing) {
    const m = q.quote_no.match(/(\d+)$/);
    if (m) maxSeq = Math.max(maxSeq, Number(m[1]));
  }
  return `NXS-QT-${year}-${String(maxSeq + 1).padStart(3, "0")}`;
}

export async function createQuotation(
  data: Partial<Omit<QuotationRecord, "id" | "created_at" | "updated_at">> & {
    quote_no: string;
    client_name: string;
  }
): Promise<QuotationRecord> {
  await ensureErpTables();
  const normalized = normQuotation({ ...data, id: 0 });

  if (pgConnected && pool) {
    const res = await pool.query(
      `INSERT INTO nexsolia_quotations (
        quote_no, lead_id, customer_id, status, issue_date, valid_until, solution_subtitle,
        client_name, client_org, client_mobile, client_email, client_address,
        items, discount_type, discount_value, vat_percent, subtotal, grand_total,
        policy_template_id, warranty_summary, notes, include_policy_page,
        policy_heading, customer_sig_note, auth_sig_note,
        product_warranty_items, service_warranty_items, hardware_policy_items, converted_invoice_id
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13::jsonb,$14,$15,$16,$17,$18,$19,$20::jsonb,$21::jsonb,$22,$23,$24,$25,$26::jsonb,$27::jsonb,$28::jsonb,$29)
      RETURNING *`,
      [
        normalized.quote_no,
        normalized.lead_id,
        normalized.customer_id,
        normalized.status,
        normalized.issue_date,
        normalized.valid_until,
        normalized.solution_subtitle,
        normalized.client_name,
        normalized.client_org,
        normalized.client_mobile,
        normalized.client_email,
        normalized.client_address,
        JSON.stringify(normalized.items),
        normalized.discount_type,
        normalized.discount_value,
        normalized.vat_percent,
        normalized.subtotal,
        normalized.grand_total,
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
        normalized.converted_invoice_id,
      ]
    );
    const created = normQuotation(res.rows[0]);
    const local = readJsonStore(QUOTATIONS_PATH, SEED_QUOTATIONS);
    writeJsonStore(QUOTATIONS_PATH, [created, ...local.filter((x) => x.id !== created.id)]);

    if (created.lead_id) {
      await updateLead(created.lead_id, {
        quotation_id: created.id,
        stage: "proposal_sent",
      });
    }
    return created;
  }

  const local = readJsonStore(QUOTATIONS_PATH, SEED_QUOTATIONS);
  const nextId = local.reduce((m, x) => Math.max(m, x.id), 0) + 1;
  const now = new Date().toISOString();
  const created = normQuotation({
    ...normalized,
    id: nextId,
    created_at: now,
    updated_at: now,
  });
  writeJsonStore(QUOTATIONS_PATH, [created, ...local]);
  if (created.lead_id) {
    await updateLead(created.lead_id, { quotation_id: created.id, stage: "proposal_sent" });
  }
  return created;
}

export async function updateQuotation(
  id: number,
  data: Partial<Omit<QuotationRecord, "id" | "created_at" | "updated_at">>
): Promise<QuotationRecord | null> {
  await ensureErpTables();
  const existing = await getQuotationById(id);
  if (!existing) return null;
  const merged = normQuotation({
    ...existing,
    ...data,
    id,
    updated_at: new Date().toISOString(),
  });

  if (pgConnected && pool) {
    const res = await pool.query(
      `UPDATE nexsolia_quotations SET
        quote_no=$1, lead_id=$2, customer_id=$3, status=$4, issue_date=$5, valid_until=$6,
        solution_subtitle=$7, client_name=$8, client_org=$9, client_mobile=$10, client_email=$11,
        client_address=$12, items=$13::jsonb, discount_type=$14, discount_value=$15, vat_percent=$16,
        subtotal=$17, grand_total=$18, policy_template_id=$19, warranty_summary=$20::jsonb,
        notes=$21::jsonb, include_policy_page=$22, policy_heading=$23, customer_sig_note=$24,
        auth_sig_note=$25, product_warranty_items=$26::jsonb, service_warranty_items=$27::jsonb,
        hardware_policy_items=$28::jsonb, converted_invoice_id=$29, updated_at=NOW()
       WHERE id=$30 RETURNING *`,
      [
        merged.quote_no,
        merged.lead_id,
        merged.customer_id,
        merged.status,
        merged.issue_date,
        merged.valid_until,
        merged.solution_subtitle,
        merged.client_name,
        merged.client_org,
        merged.client_mobile,
        merged.client_email,
        merged.client_address,
        JSON.stringify(merged.items),
        merged.discount_type,
        merged.discount_value,
        merged.vat_percent,
        merged.subtotal,
        merged.grand_total,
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
        merged.converted_invoice_id,
        id,
      ]
    );
    if (res.rows.length > 0) {
      const updated = normQuotation(res.rows[0]);
      const local = readJsonStore(QUOTATIONS_PATH, SEED_QUOTATIONS);
      writeJsonStore(QUOTATIONS_PATH, local.map((x) => (x.id === id ? updated : x)));
      return updated;
    }
  }
  const local = readJsonStore(QUOTATIONS_PATH, SEED_QUOTATIONS);
  writeJsonStore(QUOTATIONS_PATH, local.map((x) => (x.id === id ? merged : x)));
  return merged;
}

export async function deleteQuotation(id: number): Promise<boolean> {
  await ensureErpTables();
  if (pgConnected && pool) {
    await pool.query("DELETE FROM nexsolia_quotations WHERE id = $1", [id]);
  }
  const local = readJsonStore(QUOTATIONS_PATH, SEED_QUOTATIONS);
  writeJsonStore(QUOTATIONS_PATH, local.filter((x) => x.id !== id));
  return true;
}

export async function convertQuotationToInvoice(quotationId: number) {
  const quote = await getQuotationById(quotationId);
  if (!quote) throw new Error("Quotation not found");

  const nextNo = await getNextInvoiceNumber();
  const todayFormatted = new Date().toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });

  const invoice = await createInvoice({
    invoice_no: nextNo,
    customer_id: quote.customer_id,
    quotation_id: quote.id,
    invoice_date: todayFormatted,
    due_date: todayFormatted,
    solution_subtitle: quote.solution_subtitle,
    payment_status: "unpaid",
    client_name: quote.client_name,
    client_org: quote.client_org,
    client_mobile: quote.client_mobile,
    client_email: quote.client_email,
    client_address: quote.client_address,
    items: quote.items,
    discount_type: quote.discount_type,
    discount: quote.discount_value,
    vat_percent: quote.vat_percent,
    amount_paid: 0,
    balance_due: quote.grand_total,
    payments: [],
    stock_deducted: false,
    policy_template_id: quote.policy_template_id,
    warranty_summary: quote.warranty_summary,
    notes: quote.notes,
    include_policy_page: quote.include_policy_page,
    policy_heading: quote.policy_heading,
    customer_sig_note: "Received goods in good condition",
    auth_sig_note: quote.auth_sig_note,
    product_warranty_items: quote.product_warranty_items,
    service_warranty_items: quote.service_warranty_items,
    hardware_policy_items: quote.hardware_policy_items,
  });

  await updateQuotation(quote.id, {
    status: "converted",
    converted_invoice_id: invoice.id,
  });

  if (quote.lead_id) {
    await updateLead(quote.lead_id, {
      stage: "won",
      quotation_id: quote.id,
    });
  }

  return invoice;
}

// ==========================================
// 6. EXECUTIVE ERP KPI AGGREGATION
// ==========================================
export async function getErpDashboardStats() {
  const [leads, quotations, invoices, customers, services] = await Promise.all([
    listLeads(),
    listQuotations(),
    listInvoices(),
    listCustomers(),
    listServices(true),
  ]);

  const openLeads = leads.filter((l) => l.stage !== "won" && l.stage !== "lost");
  const pipelineValue = openLeads.reduce((s, l) => s + Number(l.estimated_budget || 0), 0);

  const activeQuotes = quotations.filter(
    (q) => q.status !== "rejected" && q.status !== "expired" && q.status !== "converted"
  );
  const quotesValue = activeQuotes.reduce((s, q) => s + Number(q.grand_total || 0), 0);

  let totalInvoiced = 0;
  let totalCollected = 0;
  let totalDue = 0;
  for (const inv of invoices) {
    const fin = computeDocumentFinancials({
      items: inv.items,
      discount_type: inv.discount_type,
      discount_value: inv.discount,
      vat_percent: inv.vat_percent,
      amount_paid: inv.amount_paid,
    });
    totalInvoiced += fin.grandTotal;
    totalCollected += fin.amountPaid;
    totalDue += fin.balanceDue;
  }

  return {
    totalClients: customers.length,
    totalServices: services.length,
    totalLeads: leads.length,
    openLeadsCount: openLeads.length,
    wonLeadsCount: leads.filter((l) => l.stage === "won").length,
    pipelineValue,
    totalQuotations: quotations.length,
    activeQuotationsCount: activeQuotes.length,
    quotesValue,
    totalInvoices: invoices.length,
    totalInvoiced,
    totalCollected,
    totalDue,
  };
}
