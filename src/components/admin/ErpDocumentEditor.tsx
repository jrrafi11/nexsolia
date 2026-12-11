"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Save,
  Printer,
  Copy,
  Trash2,
  Plus,
  Search,
  Upload,
  X,
  CheckCircle2,
  Loader2,
  Building2,
  Package,
  Wrench,
  ShieldCheck,
  BookOpen,
  ArrowUp,
  ArrowDown,
  CreditCard,
  Box,
  FileCheck2,
  Users,
} from "lucide-react";
import {
  type ErpLineItem,
  type WarrantyCoverageRow,
  type WarrantyPolicyBullet,
  type CustomerRecord,
  type ServiceRecord,
  type PolicyTemplateRecord,
  type InvoicePaymentRecord,
  type QuotationStatus,
  computeDocumentFinancials,
} from "@/lib/erp-types";
import { bdtAmountInWords } from "@/lib/number-to-words";

export interface EditableErpDoc {
  id: number;
  docNo: string;
  leadId?: number | null;
  customerId?: number | null;
  quotationId?: number | null;
  convertedInvoiceId?: number | null;
  status: string;
  issueDate: string;
  secondaryDate: string;
  solutionSubtitle: string;
  clientName: string;
  clientOrg: string;
  clientMobile: string;
  clientEmail: string;
  clientAddress: string;
  items: ErpLineItem[];
  discountType: "flat" | "percent";
  discountValue: number;
  vatPercent: number;
  amountPaid: number;
  payments: InvoicePaymentRecord[];
  stockDeducted: boolean;
  policyTemplateId: number | null;
  warrantySummary: WarrantyCoverageRow[];
  notes: string[];
  includePolicyPage: boolean;
  policyHeading: string;
  customerSigNote: string;
  authSigNote: string;
  productWarrantyItems: WarrantyPolicyBullet[];
  serviceWarrantyItems: WarrantyPolicyBullet[];
  hardwarePolicyItems: WarrantyPolicyBullet[];
}

interface CatalogQuickProduct {
  id: number;
  name: string;
  sku?: string;
  price: number;
  primary_image?: string;
  short_description?: string;
}

function stripHtml(s: string): string {
  return (s || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

export default function ErpDocumentEditor({
  mode,
  initialDoc,
  isNewInitial = false,
  customers,
  services,
  policies,
}: {
  mode: "quotation" | "invoice";
  initialDoc: EditableErpDoc;
  isNewInitial?: boolean;
  customers: CustomerRecord[];
  services: ServiceRecord[];
  policies: PolicyTemplateRecord[];
}) {
  const router = useRouter();
  const [doc, setDoc] = useState<EditableErpDoc>(initialDoc);
  const [isNew, setIsNew] = useState<boolean>(isNewInitial);
  const [saving, setSaving] = useState(false);
  const [converting, setConverting] = useState(false);
  const [deductingStock, setDeductingStock] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Pickers & Modals
  const [clientPickerOpen, setClientPickerOpen] = useState(false);
  const [clientSearch, setClientSearch] = useState("");
  const [productPickerOpen, setProductPickerOpen] = useState(false);
  const [productSearch, setProductSearch] = useState("");
  const [catalogProducts, setCatalogProducts] = useState<CatalogQuickProduct[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [servicePickerOpen, setServicePickerOpen] = useState(false);
  const [uploadingIdx, setUploadingIdx] = useState<number | null>(null);

  // Payment Modal (Invoice Mode)
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [paymentForm, setPaymentForm] = useState({
    amount: 0,
    method: "Cash",
    date: new Date().toISOString().slice(0, 10),
    reference: "",
    note: "",
  });

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  };

  useEffect(() => {
    if (!productPickerOpen || catalogProducts.length > 0) return;
    setLoadingProducts(true);
    fetch("/api/admin/products?limit=200")
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d.products)) setCatalogProducts(d.products);
      })
      .catch(() => {})
      .finally(() => setLoadingProducts(false));
  }, [productPickerOpen, catalogProducts.length]);

  const fin = useMemo(
    () =>
      computeDocumentFinancials({
        items: doc.items,
        discount_type: doc.discountType,
        discount_value: doc.discountValue,
        vat_percent: doc.vatPercent,
        amount_paid: doc.amountPaid,
      }),
    [doc.items, doc.discountType, doc.discountValue, doc.vatPercent, doc.amountPaid]
  );

  const listHref = mode === "quotation" ? "/admin/quotations" : "/admin/invoices";
  const apiBase =
    mode === "quotation" ? "/api/admin/quotations" : "/api/admin/invoices";
  const printHref =
    mode === "quotation"
      ? `/admin/quotations/${doc.id}/print`
      : `/admin/invoices/${doc.id}/print`;

  const applyPolicyTemplate = (tplId: number) => {
    const tpl = policies.find((p) => p.id === tplId);
    if (!tpl) return;
    setDoc((prev) => ({
      ...prev,
      policyTemplateId: tpl.id,
      solutionSubtitle: tpl.division_subtitle,
      warrantySummary: JSON.parse(JSON.stringify(tpl.page1_warranty_summary)),
      notes: [...tpl.page1_notes],
      policyHeading: tpl.page2_heading,
      productWarrantyItems: JSON.parse(JSON.stringify(tpl.product_warranty_items)),
      serviceWarrantyItems: JSON.parse(JSON.stringify(tpl.service_warranty_items)),
      hardwarePolicyItems: JSON.parse(JSON.stringify(tpl.hardware_policy_items)),
      customerSigNote:
        mode === "quotation" ? "Proposal Approved" : tpl.customer_sig_note,
      authSigNote: tpl.auth_sig_note,
    }));
    showToast(`Applied "${tpl.name}" template.`);
  };

  const buildPayload = () => {
    if (mode === "quotation") {
      return {
        quote_no: doc.docNo.trim(),
        lead_id: doc.leadId || null,
        customer_id: doc.customerId || null,
        status: doc.status as QuotationStatus,
        issue_date: doc.issueDate,
        valid_until: doc.secondaryDate,
        solution_subtitle: doc.solutionSubtitle,
        client_name: doc.clientName.trim(),
        client_org: doc.clientOrg.trim(),
        client_mobile: doc.clientMobile.trim(),
        client_email: doc.clientEmail.trim(),
        client_address: doc.clientAddress.trim(),
        items: doc.items,
        discount_type: doc.discountType,
        discount_value: doc.discountValue,
        vat_percent: doc.vatPercent,
        policy_template_id: doc.policyTemplateId,
        warranty_summary: doc.warrantySummary,
        notes: doc.notes,
        include_policy_page: doc.includePolicyPage,
        policy_heading: doc.policyHeading,
        customer_sig_note: doc.customerSigNote,
        auth_sig_note: doc.authSigNote,
        product_warranty_items: doc.productWarrantyItems,
        service_warranty_items: doc.serviceWarrantyItems,
        hardware_policy_items: doc.hardwarePolicyItems,
      };
    }

    return {
      invoice_no: doc.docNo.trim(),
      customer_id: doc.customerId || null,
      quotation_id: doc.quotationId || null,
      invoice_date: doc.issueDate,
      due_date: doc.secondaryDate,
      solution_subtitle: doc.solutionSubtitle,
      payment_status: doc.status as "unpaid" | "paid" | "partial",
      client_name: doc.clientName.trim(),
      client_org: doc.clientOrg.trim(),
      client_mobile: doc.clientMobile.trim(),
      client_email: doc.clientEmail.trim(),
      client_address: doc.clientAddress.trim(),
      items: doc.items,
      discount_type: doc.discountType,
      discount: doc.discountValue,
      vat_percent: doc.vatPercent,
      amount_paid: doc.amountPaid,
      payments: doc.payments,
      stock_deducted: doc.stockDeducted,
      policy_template_id: doc.policyTemplateId,
      warranty_summary: doc.warrantySummary,
      notes: doc.notes,
      include_policy_page: doc.includePolicyPage,
      policy_heading: doc.policyHeading,
      customer_sig_note: doc.customerSigNote,
      auth_sig_note: doc.authSigNote,
      product_warranty_items: doc.productWarrantyItems,
      service_warranty_items: doc.serviceWarrantyItems,
      hardware_policy_items: doc.hardwarePolicyItems,
    };
  };

  const handleSave = async (): Promise<number | null> => {
    if (!doc.docNo.trim() || !doc.clientName.trim()) {
      setError("Document number and Client Name are required.");
      return null;
    }
    setSaving(true);
    setError(null);
    try {
      const url = isNew || !doc.id ? apiBase : `${apiBase}/${doc.id}`;
      const method = isNew || !doc.id ? "POST" : "PUT";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildPayload()),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to save document");
      }
      const savedObj = mode === "quotation" ? data.quotation : data.invoice;
      const savedId = Number(savedObj.id);
      if (isNew || !doc.id) {
        setDoc((prev) => ({ ...prev, id: savedId }));
        setIsNew(false);
        router.replace(
          mode === "quotation"
            ? `/admin/quotations/${savedId}`
            : `/admin/invoices/${savedId}`
        );
      }
      showToast(`${mode === "quotation" ? "Quotation" : "Invoice"} saved!`);
      return savedId;
    } catch (err: any) {
      setError(err?.message || "Failed to save.");
      return null;
    } finally {
      setSaving(false);
    }
  };

  const handleSaveAndPrint = async () => {
    const savedId = await handleSave();
    if (savedId) {
      window.open(
        mode === "quotation"
          ? `/admin/quotations/${savedId}/print`
          : `/admin/invoices/${savedId}/print`,
        "_blank"
      );
    }
  };

  const handleConvertToInvoice = async () => {
    let qId = doc.id;
    if (isNew || !qId) {
      const created = await handleSave();
      if (!created) return;
      qId = created;
    }
    setConverting(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/quotations/${qId}/convert`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Conversion failed");
      }
      router.push(`/admin/invoices/${data.invoice.id}`);
    } catch (err: any) {
      setError(err?.message || "Could not convert quotation");
    } finally {
      setConverting(false);
    }
  };

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!doc.id || paymentForm.amount <= 0) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/invoices/${doc.id}/payments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(paymentForm),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error);
      const inv = data.invoice;
      setDoc((prev) => ({
        ...prev,
        payments: inv.payments || [],
        amountPaid: inv.amount_paid || 0,
        status: inv.payment_status,
      }));
      setPaymentModalOpen(false);
      showToast("Payment recorded in ledger!");
    } catch (err: any) {
      setError(err?.message || "Failed to record payment");
    } finally {
      setSaving(false);
    }
  };

  const handleRemovePayment = async (paymentId: string) => {
    if (!doc.id || !window.confirm("Remove this payment record?")) return;
    try {
      const res = await fetch(
        `/api/admin/invoices/${doc.id}/payments?paymentId=${encodeURIComponent(paymentId)}`,
        { method: "DELETE" }
      );
      const data = await res.json();
      if (res.ok && data.success) {
        setDoc((prev) => ({
          ...prev,
          payments: data.invoice.payments || [],
          amountPaid: data.invoice.amount_paid || 0,
          status: data.invoice.payment_status,
        }));
        showToast("Payment removed.");
      }
    } catch {}
  };

  const handleDeductStock = async () => {
    if (!doc.id || doc.stockDeducted) return;
    if (
      !window.confirm(
        "Deduct product quantities on this invoice from real-time inventory stock?"
      )
    )
      return;
    setDeductingStock(true);
    try {
      const res = await fetch(`/api/admin/invoices/${doc.id}/deduct-stock`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error);
      setDoc((prev) => ({ ...prev, stockDeducted: true }));
      showToast(
        `Inventory synced! Deducted stock for ${data.deductedCount} catalog product(s).`
      );
    } catch (err: any) {
      setError(err?.message || "Stock deduction failed.");
    } finally {
      setDeductingStock(false);
    }
  };

  const handleDelete = async () => {
    if (isNew || !doc.id) return;
    if (!window.confirm(`Delete ${doc.docNo} permanently?`)) return;
    const res = await fetch(`${apiBase}/${doc.id}`, { method: "DELETE" });
    if (res.ok) router.push(listHref);
  };

  const updateItem = (idx: number, patch: Partial<ErpLineItem>) => {
    setDoc((prev) => ({
      ...prev,
      items: prev.items.map((it, i) => (i === idx ? { ...it, ...patch } : it)),
    }));
  };

  const moveItem = (idx: number, dir: -1 | 1) => {
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= doc.items.length) return;
    const arr = [...doc.items];
    const [moved] = arr.splice(idx, 1);
    arr.splice(nextIdx, 0, moved);
    setDoc((prev) => ({ ...prev, items: arr }));
  };

  const handleUploadItemImage = async (idx: number, file: File) => {
    setUploadingIdx(idx);
    setError(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (res.ok && data.url) {
        updateItem(idx, { image: data.url });
        showToast("Picture uploaded.");
      } else {
        setError(data?.error || "Image upload failed.");
      }
    } catch (err: any) {
      setError(err?.message || "Image upload failed.");
    } finally {
      setUploadingIdx(null);
    }
  };

  const filteredCustomers = customers.filter((c) => {
    if (!clientSearch.trim()) return true;
    const q = clientSearch.toLowerCase();
    return (
      c.name.toLowerCase().includes(q) ||
      c.organization.toLowerCase().includes(q) ||
      c.mobile.toLowerCase().includes(q)
    );
  });

  const filteredProducts = catalogProducts.filter((p) => {
    if (!productSearch.trim()) return true;
    const q = productSearch.toLowerCase();
    return (
      p.name.toLowerCase().includes(q) ||
      (p.sku || "").toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-5 pb-12">
      {/* ==================== TOP ERP ACTION RIBBON ==================== */}
      <div className="rounded-2xl bg-[#0a192f] border border-slate-800 px-5 py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-xl">
        <div className="flex items-center gap-3.5">
          <Link
            href={listHref}
            className="w-9 h-9 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-300"
            title="Back to Register"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                {mode === "quotation" ? "Quotation" : "Invoice"} /
              </span>
              <span className="font-mono text-base font-extrabold text-white">
                {doc.docNo}
              </span>
              {isNew && (
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-purple-500/20 text-purple-300 border border-purple-500/30">
                  NEW DRAFT
                </span>
              )}
              {mode === "invoice" && doc.quotationId && (
                <Link
                  href={`/admin/quotations/${doc.quotationId}`}
                  className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#0067E0]/15 text-[#58C4FF] border border-[#02A5F2]/30 hover:underline"
                >
                  From Quotation #{doc.quotationId}
                </Link>
              )}
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              {doc.clientName || "Select or enter client"}
              {doc.clientOrg ? ` · ${doc.clientOrg}` : ""} ·{" "}
              <span className="font-mono font-bold text-slate-200">
                ৳ {Math.round(fin.grandTotal).toLocaleString("en-US")}
              </span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {mode === "quotation" && !doc.convertedInvoiceId && (
            <button
              type="button"
              onClick={handleConvertToInvoice}
              disabled={converting}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold bg-purple-600 hover:bg-purple-500 text-white shadow-md cursor-pointer"
            >
              {converting ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <FileCheck2 className="w-3.5 h-3.5" />
              )}
              Convert to Invoice
            </button>
          )}
          {mode === "quotation" && doc.convertedInvoiceId && (
            <Link
              href={`/admin/invoices/${doc.convertedInvoiceId}`}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
            >
              View Linked Invoice →
            </Link>
          )}

          {mode === "invoice" && !isNew && doc.id > 0 && (
            <>
              <button
                type="button"
                onClick={() => {
                  setPaymentForm((pf) => ({ ...pf, amount: fin.balanceDue || fin.grandTotal }));
                  setPaymentModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 cursor-pointer"
              >
                <CreditCard className="w-3.5 h-3.5" />
                Record Payment
              </button>
              <button
                type="button"
                onClick={handleDeductStock}
                disabled={doc.stockDeducted || deductingStock}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border ${
                  doc.stockDeducted
                    ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30 cursor-default"
                    : "bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700 cursor-pointer"
                }`}
              >
                <Box className="w-3.5 h-3.5" />
                {doc.stockDeducted ? "Stock Deducted ✓" : "Deduct Stock"}
              </button>
            </>
          )}

          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-extrabold bg-[#0067E0] hover:bg-[#0284C7] text-white shadow-lg shadow-[#0067E0]/25 cursor-pointer"
          >
            {saving ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Save className="w-3.5 h-3.5" />
            )}
            Save
          </button>

          {!isNew && doc.id > 0 ? (
            <Link
              href={printHref}
              target="_blank"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-extrabold bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-600/25"
            >
              <Printer className="w-3.5 h-3.5" />
              Print / PDF
            </Link>
          ) : (
            <button
              type="button"
              onClick={handleSaveAndPrint}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-extrabold bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              Save &amp; Print PDF
            </button>
          )}
        </div>
      </div>

      {toast && (
        <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          {toast}
        </div>
      )}
      {error && (
        <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs font-semibold flex items-center justify-between">
          <span>{error}</span>
          <button type="button" onClick={() => setError(null)} className="cursor-pointer">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* ==================== SECTION 1: CLIENT & METADATA ==================== */}
      <div className="rounded-2xl bg-[#0a192f] border border-slate-800 overflow-hidden shadow-lg">
        <div className="px-5 py-3.5 border-b border-slate-800 bg-slate-900/50 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Building2 className="w-4 h-4 text-[#02A5F2]" />
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-white">
              1. Client &amp; Document Details
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setClientPickerOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-[#0067E0]/15 text-[#58C4FF] border border-[#02A5F2]/30 hover:bg-[#0067E0]/25 cursor-pointer"
            >
              <Users className="w-3.5 h-3.5" />
              Pick from Client Directory
            </button>
            {!isNew && doc.id > 0 && (
              <button
                type="button"
                onClick={handleDelete}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-rose-400 hover:bg-rose-500/10 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" /> Delete
              </button>
            )}
          </div>
        </div>

        <div className="p-5 grid grid-cols-1 md:grid-cols-12 gap-5 text-xs">
          {/* Client */}
          <div className="md:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-slate-400 font-semibold mb-1">
                Client Name *
              </label>
              <input
                type="text"
                value={doc.clientName}
                onChange={(e) => setDoc({ ...doc, clientName: e.target.value })}
                placeholder="e.g., Symum Razu"
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700/80 text-white"
              />
            </div>
            <div>
              <label className="block text-slate-400 font-semibold mb-1">
                Organization / Company
              </label>
              <input
                type="text"
                value={doc.clientOrg}
                onChange={(e) => setDoc({ ...doc, clientOrg: e.target.value })}
                placeholder="e.g., Reliance Universal School"
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700/80 text-white"
              />
            </div>
            <div>
              <label className="block text-slate-400 font-semibold mb-1">
                Mobile Number
              </label>
              <input
                type="text"
                value={doc.clientMobile}
                onChange={(e) => setDoc({ ...doc, clientMobile: e.target.value })}
                placeholder="017XXXXXXXX"
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700/80 text-white"
              />
            </div>
            <div>
              <label className="block text-slate-400 font-semibold mb-1">
                Email (Optional)
              </label>
              <input
                type="email"
                value={doc.clientEmail}
                onChange={(e) => setDoc({ ...doc, clientEmail: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700/80 text-white"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-slate-400 font-semibold mb-1">
                Billing / Site Address
              </label>
              <input
                type="text"
                value={doc.clientAddress}
                onChange={(e) =>
                  setDoc({ ...doc, clientAddress: e.target.value })
                }
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700/80 text-white"
              />
            </div>
          </div>

          {/* Document Metadata */}
          <div className="md:col-span-5 md:border-l md:border-slate-800 md:pl-5 grid grid-cols-2 gap-3.5">
            <div>
              <label className="block text-slate-400 font-semibold mb-1">
                {mode === "quotation" ? "Quotation No. *" : "Invoice No. *"}
              </label>
              <input
                type="text"
                value={doc.docNo}
                onChange={(e) => setDoc({ ...doc, docNo: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700/80 text-white font-mono font-bold"
              />
            </div>
            <div>
              <label className="block text-slate-400 font-semibold mb-1">
                Status
              </label>
              <select
                value={doc.status}
                onChange={(e) => setDoc({ ...doc, status: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700/80 text-white font-semibold"
              >
                {mode === "quotation" ? (
                  <>
                    <option value="draft">Draft</option>
                    <option value="sent">Sent to Client</option>
                    <option value="revised">Revised</option>
                    <option value="accepted">Accepted</option>
                    <option value="rejected">Rejected</option>
                    <option value="expired">Expired</option>
                    <option value="converted">Converted</option>
                  </>
                ) : (
                  <>
                    <option value="unpaid">Due / Unpaid</option>
                    <option value="partial">Partial Paid</option>
                    <option value="paid">Paid</option>
                  </>
                )}
              </select>
            </div>
            <div>
              <label className="block text-slate-400 font-semibold mb-1">
                {mode === "quotation" ? "Issue Date" : "Invoice Date"}
              </label>
              <input
                type="text"
                value={doc.issueDate}
                onChange={(e) => setDoc({ ...doc, issueDate: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700/80 text-white"
              />
            </div>
            <div>
              <label className="block text-slate-400 font-semibold mb-1">
                {mode === "quotation" ? "Valid Until" : "Due Date"}
              </label>
              <input
                type="text"
                value={doc.secondaryDate}
                onChange={(e) =>
                  setDoc({ ...doc, secondaryDate: e.target.value })
                }
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700/80 text-white"
              />
            </div>
            <div className="col-span-2">
              <label className="block text-slate-400 font-semibold mb-1">
                Division / Subtitle (under Title on PDF)
              </label>
              <input
                type="text"
                value={doc.solutionSubtitle}
                onChange={(e) =>
                  setDoc({ ...doc, solutionSubtitle: e.target.value })
                }
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700/80 text-white"
              />
            </div>
          </div>
        </div>
      </div>

      {/* ==================== SECTION 2: LINE ITEMS SPREADSHEET ==================== */}
      <div className="rounded-2xl bg-[#0a192f] border border-slate-800 overflow-hidden shadow-lg">
        <div className="px-5 py-3.5 border-b border-slate-800 bg-slate-900/50 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Package className="w-4 h-4 text-[#02A5F2]" />
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-white">
              2. Line Items, Products &amp; Services ({doc.items.length})
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setProductPickerOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-[#0067E0]/20 text-[#58C4FF] border border-[#02A5F2]/30 hover:bg-[#0067E0]/30 cursor-pointer"
            >
              <Search className="w-3.5 h-3.5" />+ Add Product
            </button>
            <button
              type="button"
              onClick={() => setServicePickerOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-amber-500/15 text-amber-300 border border-amber-500/30 hover:bg-amber-500/25 cursor-pointer"
            >
              <Wrench className="w-3.5 h-3.5" />+ Add Service
            </button>
            <button
              type="button"
              onClick={() =>
                setDoc((prev) => ({
                  ...prev,
                  items: [
                    ...prev.items,
                    {
                      id: `item-${Date.now()}`,
                      item_type: "custom",
                      name: "",
                      description: "",
                      image: "",
                      qty: 1,
                      unit_price: 0,
                    },
                  ],
                }))
              }
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Custom Line
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-950/70 border-b border-slate-800 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                <th className="py-2.5 px-3 w-12 text-center">Order</th>
                <th className="py-2.5 px-3 w-20 text-center">Picture</th>
                <th className="py-2.5 px-3">Item Name &amp; Description</th>
                <th className="py-2.5 px-3 w-20 text-center">Qty</th>
                <th className="py-2.5 px-3 w-32 text-right">
                  Unit Price (৳)
                </th>
                <th className="py-2.5 px-3 w-32 text-right">Amount (৳)</th>
                <th className="py-2.5 px-3 w-12 text-center" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {doc.items.map((item, idx) => {
                const lineTotal =
                  Number(item.qty || 0) * Number(item.unit_price || 0);
                return (
                  <tr key={item.id || idx} className="align-top hover:bg-slate-900/30">
                    <td className="py-3 px-2 text-center">
                      <div className="flex flex-col items-center gap-0.5 text-slate-400">
                        <button
                          type="button"
                          onClick={() => moveItem(idx, -1)}
                          disabled={idx === 0}
                          className="p-0.5 hover:text-white disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <span className="font-mono text-[10px]">{idx + 1}</span>
                        <button
                          type="button"
                          onClick={() => moveItem(idx, 1)}
                          disabled={idx === doc.items.length - 1}
                          className="p-0.5 hover:text-white disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                    <td className="py-3 px-2 text-center">
                      <div className="flex flex-col items-center gap-1">
                        {item.image ? (
                          <img
                            src={item.image}
                            alt={item.name}
                            className="w-11 h-11 rounded-lg object-contain bg-white p-0.5 border border-slate-700"
                          />
                        ) : (
                          <div className="w-11 h-11 rounded-lg bg-slate-900 border border-dashed border-slate-700 flex items-center justify-center text-[9px] text-slate-500">
                            No img
                          </div>
                        )}
                        <label className="text-[10px] font-semibold text-[#58C4FF] hover:underline cursor-pointer inline-flex items-center gap-0.5">
                          {uploadingIdx === idx ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          ) : (
                            <Upload className="w-3 h-3" />
                          )}
                          <span>Upload</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              e.target.value = "";
                              if (f) handleUploadItemImage(idx, f);
                            }}
                          />
                        </label>
                      </div>
                    </td>
                    <td className="py-3 px-3 space-y-1.5">
                      <input
                        type="text"
                        value={item.name}
                        onChange={(e) => updateItem(idx, { name: e.target.value })}
                        placeholder="Item or service title"
                        className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700/80 text-white font-bold"
                      />
                      <textarea
                        rows={2}
                        value={item.description}
                        onChange={(e) =>
                          updateItem(idx, { description: e.target.value })
                        }
                        placeholder="Technical specs or service details"
                        className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-300"
                      />
                    </td>
                    <td className="py-3 px-3">
                      <input
                        type="number"
                        min={1}
                        value={item.qty}
                        onChange={(e) =>
                          updateItem(idx, {
                            qty: Math.max(1, Number(e.target.value) || 1),
                          })
                        }
                        className="w-full px-2 py-1.5 rounded-lg bg-slate-950 border border-slate-700/80 text-white text-center font-semibold"
                      />
                    </td>
                    <td className="py-3 px-3">
                      <input
                        type="number"
                        min={0}
                        value={item.unit_price}
                        onChange={(e) =>
                          updateItem(idx, {
                            unit_price: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700/80 text-white text-right font-mono font-semibold"
                      />
                    </td>
                    <td className="py-3 px-3 text-right font-mono font-bold text-white pt-4 whitespace-nowrap">
                      ৳ {Math.round(lineTotal).toLocaleString("en-US")}
                    </td>
                    <td className="py-3 px-2 text-center pt-3.5">
                      <button
                        type="button"
                        onClick={() =>
                          setDoc((prev) => ({
                            ...prev,
                            items: prev.items.filter((_, i) => i !== idx),
                          }))
                        }
                        className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Financial Summary & Notes */}
        <div className="p-5 border-t border-slate-800 bg-slate-900/40 flex flex-col md:flex-row justify-between gap-6 text-xs">
          <div className="flex-1 space-y-3">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                Page 1 Notes &amp; Terms (one per line)
              </label>
              <textarea
                rows={3}
                value={doc.notes.join("\n")}
                onChange={(e) =>
                  setDoc({
                    ...doc,
                    notes: e.target.value
                      .split("\n")
                      .map((s) => s.trim())
                      .filter(Boolean),
                  })
                }
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-200"
              />
            </div>
            <div className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-300">
              <span className="text-[10px] font-bold uppercase text-[#58C4FF] mr-2">
                Amount in Words:
              </span>
              <span className="font-semibold text-white">
                {bdtAmountInWords(fin.grandTotal)}
              </span>
            </div>
          </div>

          <div className="w-full md:w-88 rounded-xl bg-slate-950 border border-slate-800 p-4 space-y-2.5">
            <div className="flex items-center justify-between text-slate-300">
              <span>Subtotal</span>
              <span className="font-mono font-bold">
                ৳ {Math.round(fin.subtotal).toLocaleString("en-US")}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2 text-slate-300">
              <div className="flex items-center gap-1.5">
                <span>Discount</span>
                <select
                  value={doc.discountType}
                  onChange={(e) =>
                    setDoc({
                      ...doc,
                      discountType: e.target.value as "flat" | "percent",
                    })
                  }
                  className="px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-[10px] text-white"
                >
                  <option value="flat">৳ Flat</option>
                  <option value="percent">% Pct</option>
                </select>
              </div>
              <input
                type="number"
                min={0}
                value={doc.discountValue}
                onChange={(e) =>
                  setDoc({
                    ...doc,
                    discountValue: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="w-28 px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-right font-mono text-white"
              />
            </div>
            <div className="flex items-center justify-between gap-2 text-slate-300">
              <span>VAT (%)</span>
              <input
                type="number"
                min={0}
                max={100}
                value={doc.vatPercent}
                onChange={(e) =>
                  setDoc({
                    ...doc,
                    vatPercent: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="w-28 px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-right font-mono text-white"
              />
            </div>
            <div className="pt-2.5 border-t border-slate-800 flex items-center justify-between">
              <span className="font-extrabold uppercase tracking-wider text-white">
                Grand Total
              </span>
              <span className="text-lg font-mono font-black text-[#58C4FF]">
                ৳ {Math.round(fin.grandTotal).toLocaleString("en-US")}
              </span>
            </div>
            {mode === "invoice" && (
              <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-xs">
                <span className="text-emerald-400 font-semibold">
                  Paid: ৳ {Math.round(fin.amountPaid).toLocaleString("en-US")}
                </span>
                <span className="text-amber-300 font-bold">
                  Due: ৳ {Math.round(fin.balanceDue).toLocaleString("en-US")}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ==================== INVOICE PAYMENT LEDGER (INVOICE MODE ONLY) ==================== */}
      {mode === "invoice" && !isNew && doc.id > 0 && (
        <div className="rounded-2xl bg-[#0a192f] border border-slate-800 overflow-hidden shadow-lg">
          <div className="px-5 py-3.5 border-b border-slate-800 bg-slate-900/50 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-emerald-400" />
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-white">
                Payment Ledger ({doc.payments.length})
              </h2>
            </div>
            <button
              type="button"
              onClick={() => {
                setPaymentForm((pf) => ({ ...pf, amount: fin.balanceDue }));
                setPaymentModalOpen(true);
              }}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Record Payment
            </button>
          </div>
          <div className="p-4 text-xs">
            {doc.payments.length === 0 ? (
              <div className="text-slate-500 text-center py-4">
                No payments recorded yet. Full balance of ৳{" "}
                {Math.round(fin.balanceDue).toLocaleString("en-US")} is due.
              </div>
            ) : (
              <div className="divide-y divide-slate-800">
                {doc.payments.map((p) => (
                  <div
                    key={p.id}
                    className="py-2.5 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div>
                      <span className="font-bold text-white">{p.method}</span>
                      {p.reference && (
                        <span className="ml-2 font-mono text-slate-400">
                          Ref: {p.reference}
                        </span>
                      )}
                      {p.note && (
                        <span className="ml-2 text-slate-400">· {p.note}</span>
                      )}
                      <div className="text-[11px] text-slate-500">{p.date}</div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-mono font-extrabold text-emerald-400">
                        + ৳ {Math.round(p.amount).toLocaleString("en-US")}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRemovePayment(p.id)}
                        className="text-rose-400 hover:text-rose-300 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ==================== SECTION 3: PAGE 1 WARRANTY COVERAGE ==================== */}
      <div className="rounded-2xl bg-[#0a192f] border border-slate-800 overflow-hidden shadow-lg">
        <div className="px-5 py-3.5 border-b border-slate-800 bg-slate-900/50 flex items-center justify-between">
          <h2 className="text-xs font-extrabold uppercase tracking-wider text-white">
            3. Page 1 — Warranty &amp; Service Coverage Summary
          </h2>
          <button
            type="button"
            onClick={() =>
              setDoc({
                ...doc,
                warrantySummary: [
                  ...doc.warrantySummary,
                  {
                    coverage: "",
                    period: "Refer to the accompanying Policy Document.",
                    charge: "Refer to the accompanying Policy Document.",
                  },
                ],
              })
            }
            className="text-xs font-bold text-[#58C4FF] cursor-pointer"
          >
            + Add Row
          </button>
        </div>
        <div className="p-4 space-y-2 text-xs">
          {doc.warrantySummary.map((row, idx) => (
            <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2">
              <input
                type="text"
                value={row.coverage}
                onChange={(e) => {
                  const next = [...doc.warrantySummary];
                  next[idx] = { ...row, coverage: e.target.value };
                  setDoc({ ...doc, warrantySummary: next });
                }}
                placeholder="Coverage"
                className="sm:col-span-4 px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white font-semibold"
              />
              <input
                type="text"
                value={row.period}
                onChange={(e) => {
                  const next = [...doc.warrantySummary];
                  next[idx] = { ...row, period: e.target.value };
                  setDoc({ ...doc, warrantySummary: next });
                }}
                placeholder="Period"
                className="sm:col-span-4 px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-slate-200"
              />
              <input
                type="text"
                value={row.charge}
                onChange={(e) => {
                  const next = [...doc.warrantySummary];
                  next[idx] = { ...row, charge: e.target.value };
                  setDoc({ ...doc, warrantySummary: next });
                }}
                placeholder="Charge"
                className="sm:col-span-3 px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-slate-200"
              />
              <button
                type="button"
                onClick={() =>
                  setDoc({
                    ...doc,
                    warrantySummary: doc.warrantySummary.filter(
                      (_, i) => i !== idx
                    ),
                  })
                }
                className="sm:col-span-1 text-rose-400 flex items-center justify-center cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* ==================== SECTION 4: FULL PAGE 2 POLICY EDITOR + TEMPLATE PICKER ==================== */}
      <div className="rounded-2xl bg-[#0a192f] border border-slate-800 overflow-hidden shadow-lg">
        <div className="px-5 py-3.5 border-b border-slate-800 bg-slate-900/50 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#02A5F2]" />
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-white">
              4. Page 2 — Default Policy &amp; Warranty Document (Editable)
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <select
              value={doc.policyTemplateId || ""}
              onChange={(e) => {
                const val = Number(e.target.value);
                if (val) applyPolicyTemplate(val);
              }}
              className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-slate-200 font-semibold"
            >
              <option value="">Load Default Policy Template...</option>
              {policies.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.code} — {p.name}
                </option>
              ))}
            </select>
            <label className="inline-flex items-center gap-2 font-bold text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={doc.includePolicyPage}
                onChange={(e) =>
                  setDoc({ ...doc, includePolicyPage: e.target.checked })
                }
                className="w-4 h-4 accent-[#02A5F2]"
              />
              Include Page 2 in PDF
            </label>
          </div>
        </div>

        {doc.includePolicyPage && (
          <div className="p-5 space-y-5 text-xs">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="block text-slate-400 font-semibold mb-1">
                  Page 2 Heading
                </label>
                <input
                  type="text"
                  value={doc.policyHeading}
                  onChange={(e) =>
                    setDoc({ ...doc, policyHeading: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-semibold"
                />
              </div>
              <div>
                <label className="block text-slate-400 font-semibold mb-1">
                  Customer Signature Caption
                </label>
                <input
                  type="text"
                  value={doc.customerSigNote}
                  onChange={(e) =>
                    setDoc({ ...doc, customerSigNote: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-400 font-semibold mb-1">
                  Authorized Signature Caption
                </label>
                <input
                  type="text"
                  value={doc.authSigNote}
                  onChange={(e) =>
                    setDoc({ ...doc, authSigNote: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Product Warranty */}
              <div className="p-4 rounded-xl bg-slate-900/50 border border-slate-800 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-extrabold uppercase tracking-wider text-[#58C4FF]">
                    Product Warranty Coverage
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setDoc({
                        ...doc,
                        productWarrantyItems: [
                          ...doc.productWarrantyItems,
                          { title: "Product", text: "3 Years official warranty." },
                        ],
                      })
                    }
                    className="text-[#02A5F2] font-bold cursor-pointer"
                  >
                    + Add Item
                  </button>
                </div>
                {doc.productWarrantyItems.map((w, idx) => (
                  <div key={idx} className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 space-y-1.5">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={w.title}
                        onChange={(e) => {
                          const next = [...doc.productWarrantyItems];
                          next[idx] = { ...w, title: e.target.value };
                          setDoc({ ...doc, productWarrantyItems: next });
                        }}
                        className="flex-1 px-2 py-1 rounded bg-slate-900 border border-slate-700 text-white font-bold"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setDoc({
                            ...doc,
                            productWarrantyItems:
                              doc.productWarrantyItems.filter((_, i) => i !== idx),
                          })
                        }
                        className="text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <textarea
                      rows={2}
                      value={w.text}
                      onChange={(e) => {
                        const next = [...doc.productWarrantyItems];
                        next[idx] = { ...w, text: e.target.value };
                        setDoc({ ...doc, productWarrantyItems: next });
                      }}
                      className="w-full px-2 py-1 rounded bg-slate-900 border border-slate-800 text-slate-200"
                    />
                  </div>
                ))}
              </div>

              {/* Service Warranty Plan */}
              <div className="p-4 rounded-xl bg-slate-900/50 border border-slate-800 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-extrabold uppercase tracking-wider text-[#58C4FF]">
                    Support &amp; Service Warranty Plan
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setDoc({
                        ...doc,
                        serviceWarrantyItems: [
                          ...doc.serviceWarrantyItems,
                          { title: "Service Plan", text: "Support plan terms." },
                        ],
                      })
                    }
                    className="text-[#02A5F2] font-bold cursor-pointer"
                  >
                    + Add Item
                  </button>
                </div>
                {doc.serviceWarrantyItems.map((w, idx) => (
                  <div key={idx} className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 space-y-1.5">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={w.title}
                        onChange={(e) => {
                          const next = [...doc.serviceWarrantyItems];
                          next[idx] = { ...w, title: e.target.value };
                          setDoc({ ...doc, serviceWarrantyItems: next });
                        }}
                        className="flex-1 px-2 py-1 rounded bg-slate-900 border border-slate-700 text-white font-bold"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setDoc({
                            ...doc,
                            serviceWarrantyItems:
                              doc.serviceWarrantyItems.filter((_, i) => i !== idx),
                          })
                        }
                        className="text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <textarea
                      rows={2}
                      value={w.text}
                      onChange={(e) => {
                        const next = [...doc.serviceWarrantyItems];
                        next[idx] = { ...w, text: e.target.value };
                        setDoc({ ...doc, serviceWarrantyItems: next });
                      }}
                      className="w-full px-2 py-1 rounded bg-slate-900 border border-slate-800 text-slate-200"
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Hardware Clauses */}
            <div className="p-4 rounded-xl bg-slate-900/50 border border-slate-800 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="font-extrabold uppercase tracking-wider text-[#58C4FF] flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5" />
                  Hardware &amp; Warranty Policy Clauses
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setDoc({
                      ...doc,
                      hardwarePolicyItems: [
                        ...doc.hardwarePolicyItems,
                        { title: "Clause", text: "Describe clause terms." },
                      ],
                    })
                  }
                  className="text-[#02A5F2] font-bold cursor-pointer"
                >
                  + Add Clause
                </button>
              </div>
              {doc.hardwarePolicyItems.map((w, idx) => (
                <div key={idx} className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 space-y-1.5">
                  <div className="flex items-center gap-2">
                    <span className="w-5 h-5 rounded bg-slate-800 text-slate-300 flex items-center justify-center font-bold">
                      {idx + 1}
                    </span>
                    <input
                      type="text"
                      value={w.title}
                      onChange={(e) => {
                        const next = [...doc.hardwarePolicyItems];
                        next[idx] = { ...w, title: e.target.value };
                        setDoc({ ...doc, hardwarePolicyItems: next });
                      }}
                      className="flex-1 px-2 py-1 rounded bg-slate-900 border border-slate-700 text-white font-bold"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setDoc({
                          ...doc,
                          hardwarePolicyItems: doc.hardwarePolicyItems.filter(
                            (_, i) => i !== idx
                          ),
                        })
                      }
                      className="text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <textarea
                    rows={2}
                    value={w.text}
                    onChange={(e) => {
                      const next = [...doc.hardwarePolicyItems];
                      next[idx] = { ...w, text: e.target.value };
                      setDoc({ ...doc, hardwarePolicyItems: next });
                    }}
                    className="w-full px-2 py-1 rounded bg-slate-900 border border-slate-800 text-slate-200"
                  />
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* ==================== MODALS ==================== */}

      {/* Client Picker Modal */}
      {clientPickerOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setClientPickerOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-2xl bg-[#0a192f] border border-slate-700 shadow-2xl overflow-hidden text-xs"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 border-b border-slate-800 flex items-center justify-between">
              <span className="font-extrabold text-white">Select Client</span>
              <button
                type="button"
                onClick={() => setClientPickerOpen(false)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-3 border-b border-slate-800">
              <input
                type="text"
                value={clientSearch}
                onChange={(e) => setClientSearch(e.target.value)}
                placeholder="Search client name, org or phone..."
                autoFocus
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
              />
            </div>
            <div className="max-h-80 overflow-y-auto divide-y divide-slate-800">
              {filteredCustomers.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    setDoc((prev) => ({
                      ...prev,
                      customerId: c.id,
                      clientName: c.name,
                      clientOrg: c.organization,
                      clientMobile: c.mobile,
                      clientEmail: c.email,
                      clientAddress: c.address,
                    }));
                    setClientPickerOpen(false);
                    showToast(`Selected client ${c.name}`);
                  }}
                  className="w-full p-3.5 text-left hover:bg-slate-800/60 transition cursor-pointer"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-white">{c.name}</span>
                    <span className="font-mono text-[#58C4FF]">{c.customer_code}</span>
                  </div>
                  <div className="text-slate-400 mt-0.5">
                    {c.organization ? `${c.organization} · ` : ""}
                    {c.mobile}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Product Picker Modal */}
      {productPickerOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setProductPickerOpen(false)}
        >
          <div
            className="w-full max-w-2xl rounded-2xl bg-[#0a192f] border border-slate-700 shadow-2xl overflow-hidden text-xs"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 border-b border-slate-800 flex items-center justify-between">
              <span className="font-extrabold text-white">Add Product from Catalog</span>
              <button
                type="button"
                onClick={() => setProductPickerOpen(false)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-3 border-b border-slate-800">
              <input
                type="text"
                value={productSearch}
                onChange={(e) => setProductSearch(e.target.value)}
                placeholder="Search Aqara product name or SKU..."
                autoFocus
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
              />
            </div>
            <div className="max-h-96 overflow-y-auto divide-y divide-slate-800 p-2">
              {loadingProducts ? (
                <div className="py-8 text-center text-slate-400">Loading catalog...</div>
              ) : (
                filteredProducts.slice(0, 40).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setDoc((prev) => ({
                        ...prev,
                        items: [
                          ...prev.items,
                          {
                            id: `item-${Date.now()}-${p.id}`,
                            item_type: "product",
                            product_id: p.id,
                            service_id: null,
                            name: p.name,
                            description: stripHtml(p.short_description || "").slice(0, 140) || p.name,
                            image: p.primary_image || "",
                            qty: 1,
                            unit_price: Number(p.price || 0),
                          },
                        ],
                      }));
                      setProductPickerOpen(false);
                      showToast(`Added "${p.name}"`);
                    }}
                    className="w-full p-2.5 flex items-center gap-3 text-left hover:bg-slate-800/60 rounded-xl cursor-pointer"
                  >
                    {p.primary_image && (
                      <img
                        src={p.primary_image}
                        alt={p.name}
                        className="w-10 h-10 rounded-lg object-contain bg-white p-0.5 shrink-0"
                      />
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="font-bold text-white truncate">{p.name}</div>
                      <div className="text-slate-400">
                        {p.sku ? `SKU: ${p.sku} · ` : ""}
                        {p.price > 0 ? `৳ ${p.price.toLocaleString("en-US")}` : "Contact price (editable)"}
                      </div>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-[#0067E0]/20 text-[#58C4FF] font-bold">
                      + Add
                    </span>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Services Picker Modal */}
      {servicePickerOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setServicePickerOpen(false)}
        >
          <div
            className="w-full max-w-xl rounded-2xl bg-[#0a192f] border border-slate-700 shadow-2xl overflow-hidden text-xs"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 border-b border-slate-800 flex items-center justify-between">
              <span className="font-extrabold text-white">Add Service from Catalog</span>
              <button
                type="button"
                onClick={() => setServicePickerOpen(false)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="max-h-96 overflow-y-auto divide-y divide-slate-800 p-2">
              {services.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    setDoc((prev) => ({
                      ...prev,
                      items: [
                        ...prev.items,
                        {
                          id: `srv-${Date.now()}-${s.id}`,
                          item_type: "service",
                          product_id: null,
                          service_id: s.id,
                          name: s.name,
                          description: s.description,
                          image: "",
                          qty: 1,
                          unit_price: Number(s.default_rate || 0),
                        },
                      ],
                    }));
                    setServicePickerOpen(false);
                    showToast(`Added service "${s.name}"`);
                  }}
                  className="w-full p-3 flex items-center justify-between gap-3 text-left hover:bg-slate-800/60 rounded-xl cursor-pointer"
                >
                  <div>
                    <div className="font-bold text-white">
                      <span className="font-mono text-amber-300 mr-2">{s.service_code}</span>
                      {s.name}
                    </div>
                    <div className="text-slate-400 mt-0.5">{s.description}</div>
                  </div>
                  <div className="font-mono font-bold text-[#58C4FF] shrink-0">
                    ৳ {s.default_rate.toLocaleString("en-US")}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Record Payment Modal */}
      {paymentModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setPaymentModalOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-[#0a192f] border border-slate-700 shadow-2xl overflow-hidden text-xs"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 border-b border-slate-800 flex items-center justify-between">
              <span className="font-extrabold text-white">Record Invoice Payment</span>
              <button
                type="button"
                onClick={() => setPaymentModalOpen(false)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleRecordPayment} className="p-5 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 font-semibold mb-1">
                    Amount Paid (৳) *
                  </label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={paymentForm.amount}
                    onChange={(e) =>
                      setPaymentForm({
                        ...paymentForm,
                        amount: Number(e.target.value) || 0,
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 font-semibold mb-1">
                    Method
                  </label>
                  <select
                    value={paymentForm.method}
                    onChange={(e) =>
                      setPaymentForm({ ...paymentForm, method: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
                  >
                    <option value="Cash">Cash</option>
                    <option value="bKash">bKash</option>
                    <option value="Nagad">Nagad</option>
                    <option value="Bank Transfer">Bank Transfer</option>
                    <option value="Cheque">Cheque</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 font-semibold mb-1">
                    Payment Date
                  </label>
                  <input
                    type="date"
                    value={paymentForm.date}
                    onChange={(e) =>
                      setPaymentForm({ ...paymentForm, date: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 font-semibold mb-1">
                    TrxID / Reference
                  </label>
                  <input
                    type="text"
                    value={paymentForm.reference}
                    onChange={(e) =>
                      setPaymentForm({
                        ...paymentForm,
                        reference: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono"
                  />
                </div>
              </div>
              <div>
                <label className="block text-slate-400 font-semibold mb-1">
                  Note
                </label>
                <input
                  type="text"
                  value={paymentForm.note}
                  onChange={(e) =>
                    setPaymentForm({ ...paymentForm, note: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
                />
              </div>
              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPaymentModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold cursor-pointer"
                >
                  Save Payment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
