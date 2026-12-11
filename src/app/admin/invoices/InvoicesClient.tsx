"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
  FileText,
  Plus,
  Printer,
  Save,
  Trash2,
  Copy,
  CheckCircle2,
  Loader2,
  Package,
  User,
  ShieldCheck,
  Search,
  Upload,
  X,
  Eye,
  Pencil,
  Building2,
  Receipt,
  Wrench,
  BookOpen,
} from "lucide-react";
import InvoiceDocument from "@/components/admin/InvoiceDocument";
import type { InvoiceRecord, InvoiceLineItem } from "@/lib/invoices";

interface CatalogQuickItem {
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

function formatTodayDate(): string {
  return new Date().toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

function calcInvoiceTotals(inv: InvoiceRecord) {
  const subtotal = (inv.items || []).reduce(
    (sum, it) => sum + Number(it.qty || 0) * Number(it.unit_price || 0),
    0
  );
  const discount = Math.max(0, Number(inv.discount || 0));
  const afterDiscount = Math.max(0, subtotal - discount);
  const vatAmount =
    inv.vat_percent > 0
      ? Math.round((afterDiscount * Number(inv.vat_percent)) / 100)
      : 0;
  const grandTotal = afterDiscount + vatAmount;
  return { subtotal, discount, vatAmount, grandTotal };
}

function nextInvoiceNumber(existing: InvoiceRecord[]): string {
  const year = new Date().getFullYear();
  let maxSeq = 0;
  for (const inv of existing) {
    const m = inv.invoice_no.match(/(\d+)$/);
    if (m) maxSeq = Math.max(maxSeq, Number(m[1]));
  }
  return `NXS-${year}-${String(maxSeq + 1).padStart(3, "0")}`;
}

export default function InvoicesClient({
  initialInvoices,
}: {
  initialInvoices: InvoiceRecord[];
}) {
  const [invoices, setInvoices] = useState<InvoiceRecord[]>(initialInvoices);
  const [draft, setDraft] = useState<InvoiceRecord>(initialInvoices[0]);
  const [isNew, setIsNew] = useState<boolean>(false);
  const [viewMode, setViewMode] = useState<"edit" | "preview">("edit");
  const [ledgerSearch, setLedgerSearch] = useState("");
  const [ledgerFilter, setLedgerFilter] = useState<
    "all" | "unpaid" | "partial" | "paid"
  >("all");

  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Catalog picker modal
  const [catalogOpen, setCatalogOpen] = useState(false);
  const [catalogSearch, setCatalogSearch] = useState("");
  const [catalogProducts, setCatalogProducts] = useState<CatalogQuickItem[]>(
    []
  );
  const [loadingCatalog, setLoadingCatalog] = useState(false);
  const [uploadingIdx, setUploadingIdx] = useState<number | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  };

  useEffect(() => {
    if (!catalogOpen || catalogProducts.length > 0) return;
    setLoadingCatalog(true);
    fetch("/api/admin/products?limit=200")
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d.products)) setCatalogProducts(d.products);
      })
      .catch(() => {})
      .finally(() => setLoadingCatalog(false));
  }, [catalogOpen, catalogProducts.length]);

  const totals = useMemo(() => calcInvoiceTotals(draft), [draft]);

  const filteredLedger = useMemo(() => {
    return invoices.filter((inv) => {
      if (ledgerFilter !== "all" && inv.payment_status !== ledgerFilter) {
        return false;
      }
      if (!ledgerSearch.trim()) return true;
      const q = ledgerSearch.toLowerCase();
      return (
        inv.invoice_no.toLowerCase().includes(q) ||
        inv.client_name.toLowerCase().includes(q) ||
        (inv.client_org || "").toLowerCase().includes(q) ||
        (inv.client_mobile || "").toLowerCase().includes(q)
      );
    });
  }, [invoices, ledgerFilter, ledgerSearch]);

  const handleSelectInvoice = (inv: InvoiceRecord) => {
    setDraft(JSON.parse(JSON.stringify(inv)));
    setIsNew(false);
    setError(null);
  };

  const handleNewInvoice = () => {
    const template = invoices[0] || draft;
    const fresh: InvoiceRecord = {
      ...JSON.parse(JSON.stringify(template)),
      id: 0,
      invoice_no: nextInvoiceNumber(invoices),
      invoice_date: formatTodayDate(),
      payment_status: "unpaid",
      client_name: "",
      client_org: "",
      client_mobile: "",
      client_email: "",
      client_address: "",
      items: [
        {
          id: `item-${Date.now()}`,
          name: "Installation & Service Charge",
          description: "On-site setup, pairing, and configuration",
          image: "",
          qty: 1,
          unit_price: 2000,
        },
      ],
      discount: 0,
      vat_percent: 0,
    };
    setDraft(fresh);
    setIsNew(true);
    setViewMode("edit");
    setError(null);
  };

  const handleDuplicate = () => {
    const copy: InvoiceRecord = {
      ...JSON.parse(JSON.stringify(draft)),
      id: 0,
      invoice_no: nextInvoiceNumber(invoices),
      invoice_date: formatTodayDate(),
    };
    setDraft(copy);
    setIsNew(true);
    setViewMode("edit");
    showToast("Duplicated as new draft — click Save Invoice to store.");
  };

  const handleSave = async () => {
    if (!draft.invoice_no.trim() || !draft.client_name.trim()) {
      setError("Invoice No. and Client Name are required.");
      setViewMode("edit");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const url =
        isNew || !draft.id
          ? "/api/admin/invoices"
          : `/api/admin/invoices/${draft.id}`;
      const method = isNew || !draft.id ? "POST" : "PUT";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draft),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to save invoice");
      }
      const saved: InvoiceRecord = data.invoice;
      setDraft(saved);
      setIsNew(false);
      setInvoices((prev) => {
        const exists = prev.some((x) => x.id === saved.id);
        return exists
          ? prev.map((x) => (x.id === saved.id ? saved : x))
          : [saved, ...prev];
      });
      showToast(`Invoice ${saved.invoice_no} saved successfully.`);
    } catch (err: any) {
      setError(err?.message || "Could not save invoice.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (isNew || !draft.id) return;
    if (!window.confirm(`Delete invoice ${draft.invoice_no}?`)) return;
    try {
      const res = await fetch(`/api/admin/invoices/${draft.id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Failed to delete invoice");
      const remaining = invoices.filter((x) => x.id !== draft.id);
      setInvoices(remaining);
      if (remaining.length > 0) {
        setDraft(JSON.parse(JSON.stringify(remaining[0])));
        setIsNew(false);
      } else {
        handleNewInvoice();
      }
      showToast("Invoice deleted.");
    } catch (err: any) {
      setError(err?.message || "Delete failed.");
    }
  };

  const updateItem = (idx: number, patch: Partial<InvoiceLineItem>) => {
    setDraft((prev) => ({
      ...prev,
      items: prev.items.map((it, i) => (i === idx ? { ...it, ...patch } : it)),
    }));
  };

  const addCustomItem = () => {
    setDraft((prev) => ({
      ...prev,
      items: [
        ...prev.items,
        {
          id: `item-${Date.now()}`,
          name: "",
          description: "",
          image: "",
          qty: 1,
          unit_price: 0,
        },
      ],
    }));
  };

  const addCatalogProduct = (p: CatalogQuickItem) => {
    const desc = stripHtml(p.short_description || "").slice(0, 150);
    setDraft((prev) => ({
      ...prev,
      items: [
        ...prev.items,
        {
          id: `item-${Date.now()}-${p.id}`,
          name: p.name,
          description: desc || p.name,
          image: p.primary_image || "",
          qty: 1,
          unit_price: Number(p.price || 0),
        },
      ],
    }));
    setCatalogOpen(false);
    showToast(`Added "${p.name}" to line items.`);
  };

  const removeItem = (idx: number) => {
    setDraft((prev) => ({
      ...prev,
      items: prev.items.filter((_, i) => i !== idx),
    }));
  };

  const handleUploadItemImage = async (idx: number, file: File) => {
    setUploadingIdx(idx);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (res.ok && data.url) {
        updateItem(idx, { image: data.url });
        showToast("Item image uploaded.");
      }
    } catch {
      setError("Failed to upload image.");
    } finally {
      setUploadingIdx(null);
    }
  };

  const filteredCatalog = catalogProducts.filter((p) => {
    if (!catalogSearch.trim()) return true;
    const q = catalogSearch.toLowerCase();
    return (
      p.name.toLowerCase().includes(q) ||
      (p.sku || "").toLowerCase().includes(q)
    );
  });

  const statusPill = (status: InvoiceRecord["payment_status"]) => {
    if (status === "paid")
      return "bg-emerald-500/15 text-emerald-300 border-emerald-500/30";
    if (status === "partial")
      return "bg-amber-500/15 text-amber-300 border-amber-500/30";
    return "bg-sky-500/15 text-sky-300 border-sky-500/30";
  };

  return (
    <>
      {/* Exact A4 Print Isolation */}
      <style jsx global>{`
        @media print {
          @page {
            size: A4 portrait;
            margin: 0;
          }
          html,
          body {
            background: #ffffff !important;
            margin: 0 !important;
            padding: 0 !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          aside,
          header.admin-topbar,
          .no-print {
            display: none !important;
          }
          main.admin-main {
            padding: 0 !important;
            margin: 0 !important;
            overflow: visible !important;
            background: #ffffff !important;
          }
          .invoice-page {
            width: 210mm !important;
            max-width: 210mm !important;
            min-height: 297mm !important;
            margin: 0 !important;
            box-shadow: none !important;
            page-break-after: always;
            break-after: page;
          }
          .invoice-page:last-child {
            page-break-after: auto;
            break-after: auto;
          }
        }
      `}</style>

      {/* ==================== ERP WORKSPACE (HIDDEN ON PRINT) ==================== */}
      <div className="no-print space-y-5">
        {/* ERP Top Command Bar */}
        <div className="rounded-2xl bg-[#0a192f] border border-slate-800 px-5 py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-lg">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#0067E0]/15 border border-[#02A5F2]/30 flex items-center justify-center shrink-0">
              <Receipt className="w-5 h-5 text-[#02A5F2]" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[11px] font-semibold text-slate-400">
                  Sales / Invoices /
                </span>
                <span className="text-sm font-mono font-extrabold text-white">
                  {draft.invoice_no || "NEW-DRAFT"}
                </span>
                <span
                  className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider border ${statusPill(
                    draft.payment_status
                  )}`}
                >
                  {draft.payment_status === "paid"
                    ? "Paid"
                    : draft.payment_status === "partial"
                    ? "Partial"
                    : "Unpaid"}
                </span>
                {isNew && (
                  <span className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase bg-purple-500/20 text-purple-300 border border-purple-500/30">
                    Unsaved Draft
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400 truncate mt-0.5">
                {draft.client_name || "New Client"}
                {draft.client_org ? ` · ${draft.client_org}` : ""} ·{" "}
                <span className="text-slate-200 font-semibold">
                  ৳ {Math.round(totals.grandTotal).toLocaleString("en-US")}
                </span>
              </p>
            </div>
          </div>

          {/* Right Controls: View Switcher + Actions */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Segmented View Toggle */}
            <div className="inline-flex rounded-xl bg-slate-900 p-1 border border-slate-800">
              <button
                type="button"
                onClick={() => setViewMode("edit")}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  viewMode === "edit"
                    ? "bg-[#0067E0] text-white shadow"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                <Pencil className="w-3.5 h-3.5" />
                Edit Document
              </button>
              <button
                type="button"
                onClick={() => setViewMode("preview")}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  viewMode === "preview"
                    ? "bg-[#0067E0] text-white shadow"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                A4 Preview
              </button>
            </div>

            <button
              type="button"
              onClick={handleNewInvoice}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 transition cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 text-[#02A5F2]" />
              New
            </button>

            <button
              type="button"
              onClick={handleDuplicate}
              title="Duplicate Invoice"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Duplicate</span>
            </button>

            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-extrabold bg-[#0067E0] hover:bg-[#0284C7] text-white shadow-md shadow-[#0067E0]/25 transition disabled:opacity-60 cursor-pointer"
            >
              {saving ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Save className="w-3.5 h-3.5" />
              )}
              Save Invoice
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-extrabold bg-emerald-600 hover:bg-emerald-500 text-white shadow-md shadow-emerald-600/25 transition cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              Print / PDF
            </button>
          </div>
        </div>

        {/* Alerts */}
        {toast && (
          <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-semibold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {toast}
          </div>
        )}
        {error && (
          <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs font-semibold flex items-center justify-between">
            <span>{error}</span>
            <button
              type="button"
              onClick={() => setError(null)}
              className="p-1 hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* ERP Master-Detail Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* LEFT: ERP Invoice Ledger */}
          <aside className="lg:col-span-3 rounded-2xl bg-[#0a192f] border border-slate-800 overflow-hidden shadow-lg flex flex-col">
            <div className="p-3.5 border-b border-slate-800 space-y-2.5 bg-slate-900/40">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold uppercase tracking-wider text-slate-300">
                  Invoice Ledger
                </span>
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-800 text-slate-300">
                  {invoices.length}
                </span>
              </div>

              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={ledgerSearch}
                  onChange={(e) => setLedgerSearch(e.target.value)}
                  placeholder="Search invoice # or client..."
                  className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#02A5F2]"
                />
              </div>

              <div className="flex items-center gap-1">
                {(["all", "unpaid", "partial", "paid"] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setLedgerFilter(st)}
                    className={`flex-1 py-1 rounded-md text-[10px] font-bold uppercase tracking-wide transition cursor-pointer ${
                      ledgerFilter === st
                        ? "bg-[#0067E0]/25 text-[#58C4FF] border border-[#02A5F2]/40"
                        : "bg-slate-900 text-slate-400 border border-slate-800 hover:text-white"
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            <div className="divide-y divide-slate-800/80 max-h-[68vh] overflow-y-auto">
              {filteredLedger.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500">
                  No matching invoices
                </div>
              ) : (
                filteredLedger.map((inv) => {
                  const active = !isNew && draft.id === inv.id;
                  const invTot = calcInvoiceTotals(inv).grandTotal;
                  return (
                    <button
                      key={inv.id}
                      type="button"
                      onClick={() => handleSelectInvoice(inv)}
                      className={`w-full text-left p-3.5 transition cursor-pointer ${
                        active
                          ? "bg-[#0067E0]/15 border-l-2 border-l-[#02A5F2]"
                          : "hover:bg-slate-800/40"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-extrabold text-white">
                          {inv.invoice_no}
                        </span>
                        <span className="text-xs font-extrabold text-[#58C4FF] tabular-nums">
                          ৳ {Math.round(invTot).toLocaleString("en-US")}
                        </span>
                      </div>
                      <div className="text-xs font-semibold text-slate-300 truncate mt-1">
                        {inv.client_name}
                      </div>
                      {inv.client_org && (
                        <div className="text-[11px] text-slate-500 truncate">
                          {inv.client_org}
                        </div>
                      )}
                      <div className="flex items-center justify-between mt-2">
                        <span className="text-[10px] text-slate-500">
                          {inv.invoice_date}
                        </span>
                        <span
                          className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase border ${statusPill(
                            inv.payment_status
                          )}`}
                        >
                          {inv.payment_status}
                        </span>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </aside>

          {/* RIGHT: Main ERP Editor OR Full-Scale A4 Preview */}
          <div className="lg:col-span-9 min-w-0">
            {viewMode === "preview" ? (
              <div className="rounded-2xl bg-[#0a192f] border border-slate-800 p-4 sm:p-6 shadow-xl">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-5 border-b border-slate-800">
                  <div className="text-xs text-slate-300 font-semibold flex items-center gap-2">
                    <FileText className="w-4 h-4 text-[#02A5F2]" />
                    <span>
                      Official A4 Print Preview —{" "}
                      {draft.include_policy_page ? "2 Pages" : "1 Page"}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setViewMode("edit")}
                      className="px-3.5 py-1.5 rounded-lg text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 cursor-pointer"
                    >
                      Back to Editor
                    </button>
                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-extrabold bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      Print / Save as PDF
                    </button>
                  </div>
                </div>
                <div className="overflow-x-auto pb-2">
                  <InvoiceDocument invoice={draft} />
                </div>
              </div>
            ) : (
              <div className="space-y-5">
                {/* SECTION 1: DOCUMENT HEADER & CLIENT INFORMATION */}
                <div className="rounded-2xl bg-[#0a192f] border border-slate-800 overflow-hidden shadow-lg">
                  <div className="px-5 py-3.5 border-b border-slate-800 bg-slate-900/50 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Building2 className="w-4 h-4 text-[#02A5F2]" />
                      <h2 className="text-xs font-extrabold uppercase tracking-wider text-white">
                        1. Document Header &amp; Client Information
                      </h2>
                    </div>
                    {!isNew && draft.id > 0 && (
                      <button
                        type="button"
                        onClick={handleDelete}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-400 hover:text-rose-300 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Delete
                      </button>
                    )}
                  </div>

                  <div className="p-5 grid grid-cols-1 md:grid-cols-12 gap-5">
                    {/* Left: Client Details */}
                    <div className="md:col-span-7 space-y-3.5">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-[#58C4FF] flex items-center gap-1.5">
                        <User className="w-3.5 h-3.5" />
                        Billed To (Client)
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                            Client Name *
                          </label>
                          <input
                            type="text"
                            value={draft.client_name}
                            onChange={(e) =>
                              setDraft({ ...draft, client_name: e.target.value })
                            }
                            placeholder="e.g., Symum Razu"
                            className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700/80 text-white text-xs focus:outline-none focus:border-[#02A5F2]"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                            Organization / Company
                          </label>
                          <input
                            type="text"
                            value={draft.client_org}
                            onChange={(e) =>
                              setDraft({ ...draft, client_org: e.target.value })
                            }
                            placeholder="e.g., Reliance Universal School"
                            className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700/80 text-white text-xs focus:outline-none focus:border-[#02A5F2]"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                            Mobile Number
                          </label>
                          <input
                            type="text"
                            value={draft.client_mobile}
                            onChange={(e) =>
                              setDraft({
                                ...draft,
                                client_mobile: e.target.value,
                              })
                            }
                            placeholder="017XXXXXXXX"
                            className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700/80 text-white text-xs focus:outline-none focus:border-[#02A5F2]"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                            Email Address (Optional)
                          </label>
                          <input
                            type="email"
                            value={draft.client_email}
                            onChange={(e) =>
                              setDraft({
                                ...draft,
                                client_email: e.target.value,
                              })
                            }
                            placeholder="client@company.com"
                            className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700/80 text-white text-xs focus:outline-none focus:border-[#02A5F2]"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                          Billing / Site Address
                        </label>
                        <input
                          type="text"
                          value={draft.client_address}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              client_address: e.target.value,
                            })
                          }
                          placeholder="Full street address, area, Dhaka"
                          className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700/80 text-white text-xs focus:outline-none focus:border-[#02A5F2]"
                        />
                      </div>
                    </div>

                    {/* Right: Document Meta */}
                    <div className="md:col-span-5 space-y-3.5 md:border-l md:border-slate-800 md:pl-5">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-[#58C4FF]">
                        Invoice Metadata
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                            Invoice No. *
                          </label>
                          <input
                            type="text"
                            value={draft.invoice_no}
                            onChange={(e) =>
                              setDraft({ ...draft, invoice_no: e.target.value })
                            }
                            className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700/80 text-white text-xs font-mono font-bold focus:outline-none focus:border-[#02A5F2]"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                            Invoice Date
                          </label>
                          <input
                            type="text"
                            value={draft.invoice_date}
                            onChange={(e) =>
                              setDraft({
                                ...draft,
                                invoice_date: e.target.value,
                              })
                            }
                            className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700/80 text-white text-xs focus:outline-none focus:border-[#02A5F2]"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                          Division / Subtitle
                        </label>
                        <input
                          type="text"
                          value={draft.solution_subtitle}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              solution_subtitle: e.target.value,
                            })
                          }
                          className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700/80 text-white text-xs focus:outline-none focus:border-[#02A5F2]"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                          Payment Status
                        </label>
                        <select
                          value={draft.payment_status}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              payment_status: e.target.value as any,
                            })
                          }
                          className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700/80 text-white text-xs focus:outline-none focus:border-[#02A5F2]"
                        >
                          <option value="unpaid">Due / Unpaid</option>
                          <option value="partial">Partial Paid</option>
                          <option value="paid">Paid</option>
                        </select>
                      </div>
                    </div>
                  </div>
                </div>

                {/* SECTION 2: ERP LINE ITEMS SPREADSHEET TABLE */}
                <div className="rounded-2xl bg-[#0a192f] border border-slate-800 overflow-hidden shadow-lg">
                  <div className="px-5 py-3.5 border-b border-slate-800 bg-slate-900/50 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Package className="w-4 h-4 text-[#02A5F2]" />
                      <h2 className="text-xs font-extrabold uppercase tracking-wider text-white">
                        2. Line Items &amp; Pricing ({draft.items.length})
                      </h2>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setCatalogOpen(true)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-[#0067E0]/20 text-[#58C4FF] border border-[#02A5F2]/30 hover:bg-[#0067E0]/30 transition cursor-pointer"
                      >
                        <Search className="w-3.5 h-3.5" />
                        Add from Catalog
                      </button>
                      <button
                        type="button"
                        onClick={addCustomItem}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-800 text-white border border-slate-700 hover:bg-slate-700 transition cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Add Line
                      </button>
                    </div>
                  </div>

                  {/* Full-Width ERP Table */}
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-slate-950/70 border-b border-slate-800 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          <th className="py-2.5 px-3 w-8 text-center">#</th>
                          <th className="py-2.5 px-3 w-20 text-center">
                            Picture
                          </th>
                          <th className="py-2.5 px-3">
                            Item Name &amp; Description
                          </th>
                          <th className="py-2.5 px-3 w-20 text-center">Qty</th>
                          <th className="py-2.5 px-3 w-32 text-right">
                            Unit Price (৳)
                          </th>
                          <th className="py-2.5 px-3 w-32 text-right">
                            Amount (৳)
                          </th>
                          <th className="py-2.5 px-3 w-12 text-center" />
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/80 text-xs">
                        {draft.items.map((item, idx) => {
                          const lineTotal =
                            Number(item.qty || 0) *
                            Number(item.unit_price || 0);
                          return (
                            <tr
                              key={item.id || idx}
                              className="hover:bg-slate-900/40 align-top"
                            >
                              <td className="py-3 px-3 text-center text-slate-500 font-mono pt-4">
                                {idx + 1}
                              </td>
                              <td className="py-3 px-3 text-center">
                                <div className="flex flex-col items-center gap-1.5">
                                  {item.image ? (
                                    <img
                                      src={item.image}
                                      alt={item.name}
                                      className="w-11 h-11 rounded-lg object-contain bg-white p-0.5 border border-slate-700"
                                    />
                                  ) : (
                                    <div className="w-11 h-11 rounded-lg bg-slate-900 border border-dashed border-slate-700 flex items-center justify-center text-[10px] text-slate-500">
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
                                  onChange={(e) =>
                                    updateItem(idx, { name: e.target.value })
                                  }
                                  placeholder="Product or service name"
                                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700/80 text-white text-xs font-bold focus:outline-none focus:border-[#02A5F2]"
                                />
                                <textarea
                                  rows={2}
                                  value={item.description}
                                  onChange={(e) =>
                                    updateItem(idx, {
                                      description: e.target.value,
                                    })
                                  }
                                  placeholder="Detailed specification or service scope..."
                                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-300 text-xs focus:outline-none focus:border-[#02A5F2]"
                                />
                              </td>
                              <td className="py-3 px-3">
                                <input
                                  type="number"
                                  min={1}
                                  value={item.qty}
                                  onChange={(e) =>
                                    updateItem(idx, {
                                      qty: Math.max(
                                        1,
                                        Number(e.target.value) || 1
                                      ),
                                    })
                                  }
                                  className="w-full px-2 py-1.5 rounded-lg bg-slate-950 border border-slate-700/80 text-white text-xs text-center font-semibold focus:outline-none focus:border-[#02A5F2]"
                                />
                              </td>
                              <td className="py-3 px-3">
                                <input
                                  type="number"
                                  min={0}
                                  value={item.unit_price}
                                  onChange={(e) =>
                                    updateItem(idx, {
                                      unit_price: Math.max(
                                        0,
                                        Number(e.target.value) || 0
                                      ),
                                    })
                                  }
                                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700/80 text-white text-xs text-right font-mono font-semibold focus:outline-none focus:border-[#02A5F2]"
                                />
                              </td>
                              <td className="py-3 px-3 text-right font-mono font-bold text-white pt-4 whitespace-nowrap">
                                ৳ {Math.round(lineTotal).toLocaleString("en-US")}
                              </td>
                              <td className="py-3 px-3 text-center pt-3.5">
                                <button
                                  type="button"
                                  onClick={() => removeItem(idx)}
                                  className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition cursor-pointer"
                                  title="Remove line"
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

                  {/* ERP Financial Summary Footer */}
                  <div className="p-5 border-t border-slate-800 bg-slate-900/40 flex flex-col md:flex-row justify-between gap-6">
                    {/* Notes */}
                    <div className="flex-1">
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                        Invoice Notes (Page 1 — one per line)
                      </label>
                      <textarea
                        rows={3}
                        value={draft.notes.join("\n")}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            notes: e.target.value
                              .split("\n")
                              .map((s) => s.trim())
                              .filter(Boolean),
                          })
                        }
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-200 text-xs focus:outline-none focus:border-[#02A5F2]"
                      />
                    </div>

                    {/* Right Totals Panel */}
                    <div className="w-full md:w-80 rounded-xl bg-slate-950 border border-slate-800 p-4 space-y-2.5 text-xs">
                      <div className="flex items-center justify-between text-slate-300">
                        <span>Subtotal</span>
                        <span className="font-mono font-bold">
                          ৳ {Math.round(totals.subtotal).toLocaleString("en-US")}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-3 text-slate-300">
                        <span>Discount (৳)</span>
                        <input
                          type="number"
                          min={0}
                          value={draft.discount}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              discount: Math.max(
                                0,
                                Number(e.target.value) || 0
                              ),
                            })
                          }
                          className="w-28 px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-right font-mono text-white focus:outline-none focus:border-[#02A5F2]"
                        />
                      </div>
                      <div className="flex items-center justify-between gap-3 text-slate-300">
                        <span>VAT (%)</span>
                        <input
                          type="number"
                          min={0}
                          max={100}
                          value={draft.vat_percent}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              vat_percent: Math.max(
                                0,
                                Number(e.target.value) || 0
                              ),
                            })
                          }
                          className="w-28 px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-right font-mono text-white focus:outline-none focus:border-[#02A5F2]"
                        />
                      </div>
                      <div className="pt-2.5 border-t border-slate-800 flex items-center justify-between">
                        <span className="font-extrabold uppercase tracking-wider text-white">
                          Grand Total
                        </span>
                        <span className="text-lg font-mono font-black text-[#58C4FF]">
                          ৳{" "}
                          {Math.round(totals.grandTotal).toLocaleString("en-US")}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* SECTION 3: PAGE 1 WARRANTY COVERAGE SUMMARY TABLE */}
                <div className="rounded-2xl bg-[#0a192f] border border-slate-800 overflow-hidden shadow-lg">
                  <div className="px-5 py-3.5 border-b border-slate-800 bg-slate-900/50 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Wrench className="w-4 h-4 text-[#02A5F2]" />
                      <h2 className="text-xs font-extrabold uppercase tracking-wider text-white">
                        3. Page 1 — Warranty &amp; Service Coverage Summary
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setDraft({
                          ...draft,
                          warranty_summary: [
                            ...draft.warranty_summary,
                            {
                              coverage: "",
                              period: "Refer to the accompanying Policy Document.",
                              charge: "Refer to the accompanying Policy Document.",
                            },
                          ],
                        })
                      }
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-800 hover:bg-slate-700 text-[#58C4FF] border border-slate-700 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add Row
                    </button>
                  </div>
                  <div className="p-4 space-y-2.5">
                    {draft.warranty_summary.map((row, idx) => (
                      <div
                        key={idx}
                        className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center"
                      >
                        <input
                          type="text"
                          value={row.coverage}
                          onChange={(e) => {
                            const next = [...draft.warranty_summary];
                            next[idx] = { ...row, coverage: e.target.value };
                            setDraft({ ...draft, warranty_summary: next });
                          }}
                          placeholder="Coverage (e.g., 3 Camera & 2 Memory cards)"
                          className="sm:col-span-4 px-3 py-2 rounded-lg bg-slate-950 border border-slate-700/80 text-white text-xs font-semibold focus:outline-none focus:border-[#02A5F2]"
                        />
                        <input
                          type="text"
                          value={row.period}
                          onChange={(e) => {
                            const next = [...draft.warranty_summary];
                            next[idx] = { ...row, period: e.target.value };
                            setDraft({ ...draft, warranty_summary: next });
                          }}
                          placeholder="Period"
                          className="sm:col-span-4 px-3 py-2 rounded-lg bg-slate-950 border border-slate-700/80 text-slate-200 text-xs focus:outline-none focus:border-[#02A5F2]"
                        />
                        <input
                          type="text"
                          value={row.charge}
                          onChange={(e) => {
                            const next = [...draft.warranty_summary];
                            next[idx] = { ...row, charge: e.target.value };
                            setDraft({ ...draft, warranty_summary: next });
                          }}
                          placeholder="Charge"
                          className="sm:col-span-3 px-3 py-2 rounded-lg bg-slate-950 border border-slate-700/80 text-slate-200 text-xs focus:outline-none focus:border-[#02A5F2]"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setDraft({
                              ...draft,
                              warranty_summary: draft.warranty_summary.filter(
                                (_, i) => i !== idx
                              ),
                            })
                          }
                          className="sm:col-span-1 p-2 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 flex justify-center cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* SECTION 4: FULL PAGE 2 EDITOR (WARRANTY & SERVICE POLICY) */}
                <div className="rounded-2xl bg-[#0a192f] border border-slate-800 overflow-hidden shadow-lg">
                  <div className="px-5 py-3.5 border-b border-slate-800 bg-slate-900/50 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-[#02A5F2]" />
                      <h2 className="text-xs font-extrabold uppercase tracking-wider text-white">
                        4. Page 2 — Warranty &amp; Service Policy (Fully Editable)
                      </h2>
                    </div>
                    <label className="inline-flex items-center gap-2.5 text-xs font-bold text-slate-200 cursor-pointer select-none">
                      <span>Include Page 2 in PDF</span>
                      <input
                        type="checkbox"
                        checked={draft.include_policy_page}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            include_policy_page: e.target.checked,
                          })
                        }
                        className="w-4 h-4 accent-[#02A5F2] rounded cursor-pointer"
                      />
                    </label>
                  </div>

                  {draft.include_policy_page && (
                    <div className="p-5 space-y-6">
                      {/* Page 2 Header & Signature Captions */}
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                            Policy Document Heading
                          </label>
                          <input
                            type="text"
                            value={
                              draft.policy_heading ||
                              "Warranty & Service Policy"
                            }
                            onChange={(e) =>
                              setDraft({
                                ...draft,
                                policy_heading: e.target.value,
                              })
                            }
                            className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700/80 text-white text-xs font-semibold focus:outline-none focus:border-[#02A5F2]"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                            Customer Signature Caption
                          </label>
                          <input
                            type="text"
                            value={
                              draft.customer_sig_note ||
                              "Received goods in good condition"
                            }
                            onChange={(e) =>
                              setDraft({
                                ...draft,
                                customer_sig_note: e.target.value,
                              })
                            }
                            className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700/80 text-white text-xs focus:outline-none focus:border-[#02A5F2]"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                            Authorized Signature Caption
                          </label>
                          <input
                            type="text"
                            value={
                              draft.auth_sig_note ||
                              "Smart Home Automation — Security Solution"
                            }
                            onChange={(e) =>
                              setDraft({
                                ...draft,
                                auth_sig_note: e.target.value,
                              })
                            }
                            className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700/80 text-white text-xs focus:outline-none focus:border-[#02A5F2]"
                          />
                        </div>
                      </div>

                      {/* 2-Column Editors: Product Warranty Coverage + Support & Service Plan */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                        {/* Product Warranty Coverage */}
                        <div className="rounded-xl bg-slate-900/50 border border-slate-800 p-4 space-y-3">
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#58C4FF]">
                              Product Warranty Coverage
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setDraft({
                                  ...draft,
                                  product_warranty_items: [
                                    ...draft.product_warranty_items,
                                    {
                                      title: "Product Name",
                                      text: "3 Years official warranty from the date of invoice.",
                                    },
                                  ],
                                })
                              }
                              className="inline-flex items-center gap-1 text-[11px] font-bold text-[#02A5F2] hover:underline cursor-pointer"
                            >
                              <Plus className="w-3 h-3" /> Add Item
                            </button>
                          </div>
                          {draft.product_warranty_items.map((w, idx) => (
                            <div
                              key={idx}
                              className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2"
                            >
                              <div className="flex items-center gap-2">
                                <input
                                  type="text"
                                  value={w.title}
                                  onChange={(e) => {
                                    const next = [
                                      ...draft.product_warranty_items,
                                    ];
                                    next[idx] = { ...w, title: e.target.value };
                                    setDraft({
                                      ...draft,
                                      product_warranty_items: next,
                                    });
                                  }}
                                  placeholder="Product title"
                                  className="flex-1 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-bold text-white focus:outline-none focus:border-[#02A5F2]"
                                />
                                <button
                                  type="button"
                                  onClick={() =>
                                    setDraft({
                                      ...draft,
                                      product_warranty_items:
                                        draft.product_warranty_items.filter(
                                          (_, i) => i !== idx
                                        ),
                                    })
                                  }
                                  className="text-slate-500 hover:text-rose-400 p-1 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                              <textarea
                                rows={2}
                                value={w.text}
                                onChange={(e) => {
                                  const next = [
                                    ...draft.product_warranty_items,
                                  ];
                                  next[idx] = { ...w, text: e.target.value };
                                  setDraft({
                                    ...draft,
                                    product_warranty_items: next,
                                  });
                                }}
                                placeholder="Warranty terms..."
                                className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs text-slate-200 focus:outline-none focus:border-[#02A5F2]"
                              />
                            </div>
                          ))}
                        </div>

                        {/* Support & Service Warranty Plan */}
                        <div className="rounded-xl bg-slate-900/50 border border-slate-800 p-4 space-y-3">
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#58C4FF]">
                              Support &amp; Service Warranty Plan
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setDraft({
                                  ...draft,
                                  service_warranty_items: [
                                    ...draft.service_warranty_items,
                                    {
                                      title: "Service Plan",
                                      text: "Describe support coverage and terms.",
                                    },
                                  ],
                                })
                              }
                              className="inline-flex items-center gap-1 text-[11px] font-bold text-[#02A5F2] hover:underline cursor-pointer"
                            >
                              <Plus className="w-3 h-3" /> Add Item
                            </button>
                          </div>
                          {draft.service_warranty_items.map((w, idx) => (
                            <div
                              key={idx}
                              className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2"
                            >
                              <div className="flex items-center gap-2">
                                <input
                                  type="text"
                                  value={w.title}
                                  onChange={(e) => {
                                    const next = [
                                      ...draft.service_warranty_items,
                                    ];
                                    next[idx] = { ...w, title: e.target.value };
                                    setDraft({
                                      ...draft,
                                      service_warranty_items: next,
                                    });
                                  }}
                                  placeholder="Plan title"
                                  className="flex-1 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-bold text-white focus:outline-none focus:border-[#02A5F2]"
                                />
                                <button
                                  type="button"
                                  onClick={() =>
                                    setDraft({
                                      ...draft,
                                      service_warranty_items:
                                        draft.service_warranty_items.filter(
                                          (_, i) => i !== idx
                                        ),
                                    })
                                  }
                                  className="text-slate-500 hover:text-rose-400 p-1 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                              <textarea
                                rows={2}
                                value={w.text}
                                onChange={(e) => {
                                  const next = [
                                    ...draft.service_warranty_items,
                                  ];
                                  next[idx] = { ...w, text: e.target.value };
                                  setDraft({
                                    ...draft,
                                    service_warranty_items: next,
                                  });
                                }}
                                placeholder="Support details..."
                                className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs text-slate-200 focus:outline-none focus:border-[#02A5F2]"
                              />
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Camera & Hardware Warranty Policy Clauses */}
                      <div className="rounded-xl bg-slate-900/50 border border-slate-800 p-4 space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#58C4FF] flex items-center gap-1.5">
                            <BookOpen className="w-3.5 h-3.5" />
                            Hardware Warranty Policy Clauses (Numbered List)
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setDraft({
                                ...draft,
                                hardware_policy_items: [
                                  ...draft.hardware_policy_items,
                                  {
                                    title: "Policy Clause",
                                    text: "Enter warranty clause description.",
                                  },
                                ],
                              })
                            }
                            className="inline-flex items-center gap-1 text-[11px] font-bold text-[#02A5F2] hover:underline cursor-pointer"
                          >
                            <Plus className="w-3 h-3" /> Add Clause
                          </button>
                        </div>
                        <div className="space-y-2.5">
                          {draft.hardware_policy_items.map((w, idx) => (
                            <div
                              key={idx}
                              className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2"
                            >
                              <div className="flex items-center gap-2">
                                <span className="w-6 h-6 rounded-md bg-slate-800 text-slate-300 text-[11px] font-bold flex items-center justify-center shrink-0">
                                  {idx + 1}
                                </span>
                                <input
                                  type="text"
                                  value={w.title}
                                  onChange={(e) => {
                                    const next = [
                                      ...draft.hardware_policy_items,
                                    ];
                                    next[idx] = { ...w, title: e.target.value };
                                    setDraft({
                                      ...draft,
                                      hardware_policy_items: next,
                                    });
                                  }}
                                  placeholder="Clause heading"
                                  className="flex-1 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-bold text-white focus:outline-none focus:border-[#02A5F2]"
                                />
                                <button
                                  type="button"
                                  onClick={() =>
                                    setDraft({
                                      ...draft,
                                      hardware_policy_items:
                                        draft.hardware_policy_items.filter(
                                          (_, i) => i !== idx
                                        ),
                                    })
                                  }
                                  className="text-slate-500 hover:text-rose-400 p-1 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                              <textarea
                                rows={2}
                                value={w.text}
                                onChange={(e) => {
                                  const next = [...draft.hardware_policy_items];
                                  next[idx] = { ...w, text: e.target.value };
                                  setDraft({
                                    ...draft,
                                    hardware_policy_items: next,
                                  });
                                }}
                                placeholder="Clause text..."
                                className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs text-slate-200 focus:outline-none focus:border-[#02A5F2]"
                              />
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Product Catalog Picker Modal */}
        {catalogOpen && (
          <div
            className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setCatalogOpen(false)}
          >
            <div
              className="w-full max-w-2xl rounded-2xl bg-[#0a192f] border border-slate-700 shadow-2xl overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-5 py-3.5 border-b border-slate-800 flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-extrabold text-white">
                  <Package className="w-4 h-4 text-[#02A5F2]" />
                  Insert Product from Catalog
                </div>
                <button
                  type="button"
                  onClick={() => setCatalogOpen(false)}
                  className="text-slate-400 hover:text-white p-1 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-4 border-b border-slate-800">
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={catalogSearch}
                    onChange={(e) => setCatalogSearch(e.target.value)}
                    placeholder="Search Aqara products by name or SKU..."
                    autoFocus
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:border-[#02A5F2]"
                  />
                </div>
              </div>
              <div className="max-h-96 overflow-y-auto divide-y divide-slate-800/80 p-2">
                {loadingCatalog ? (
                  <div className="py-10 text-center text-xs text-slate-400">
                    Loading catalog products...
                  </div>
                ) : filteredCatalog.length === 0 ? (
                  <div className="py-10 text-center text-xs text-slate-400">
                    No products matched &ldquo;{catalogSearch}&rdquo;
                  </div>
                ) : (
                  filteredCatalog.slice(0, 40).map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => addCatalogProduct(p)}
                      className="w-full p-2.5 flex items-center gap-3 text-left hover:bg-slate-800/60 rounded-xl transition cursor-pointer"
                    >
                      {p.primary_image && (
                        <img
                          src={p.primary_image}
                          alt={p.name}
                          className="w-10 h-10 rounded-lg object-contain bg-white p-0.5 shrink-0"
                        />
                      )}
                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-bold text-white truncate">
                          {p.name}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {p.sku ? `SKU: ${p.sku} · ` : ""}
                          {p.price > 0
                            ? `৳ ${p.price.toLocaleString("en-US")}`
                            : "Price editable after insert"}
                        </div>
                      </div>
                      <span className="px-2.5 py-1 rounded-lg bg-[#0067E0]/20 text-[#58C4FF] text-[11px] font-bold shrink-0">
                        + Add
                      </span>
                    </button>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ==================== PRINT-ONLY A4 DOCUMENT TARGET ==================== */}
      <div className="hidden print:block">
        <InvoiceDocument invoice={draft} />
      </div>
    </>
  );
}
