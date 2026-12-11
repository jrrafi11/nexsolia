"use client";

import React, { useState, useEffect } from "react";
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
  const [activeTab, setActiveTab] = useState<"client" | "items" | "warranty">(
    "client"
  );
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Product catalog picker state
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
        if (Array.isArray(d.products)) {
          setCatalogProducts(d.products);
        }
      })
      .catch(() => {})
      .finally(() => setLoadingCatalog(false));
  }, [catalogOpen, catalogProducts.length]);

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
          description: "On-site setup, pairing & configuration",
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
    setActiveTab("client");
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
    showToast("Duplicated as new draft — click Save to store.");
  };

  const handleSave = async () => {
    if (!draft.invoice_no.trim() || !draft.client_name.trim()) {
      setError("Please enter both Invoice No. and Client Name before saving.");
      setActiveTab("client");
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
      showToast(`Invoice ${saved.invoice_no} saved!`);
    } catch (err: any) {
      setError(err?.message || "Could not save invoice.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (isNew || !draft.id) return;
    if (
      !window.confirm(
        `Delete invoice ${draft.invoice_no}? This cannot be undone.`
      )
    ) {
      return;
    }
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
      setError(err?.message || "Delete failed");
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
    const desc = stripHtml(p.short_description || "").slice(0, 140);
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
    showToast(`Added "${p.name}" to invoice`);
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
        showToast("Item image uploaded!");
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

  const handlePrint = () => {
    window.print();
  };

  return (
    <>
      {/* Print-only isolation rules so PDF export outputs ONLY the crisp 2-page A4 invoice */}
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

      <div className="space-y-6">
        {/* Top Action Header (Hidden on Print) */}
        <div className="no-print flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-800">
          <div>
            <h1 className="text-2xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
              <FileText className="w-6 h-6 text-[#02A5F2]" />
              Invoice &amp; Warranty Studio
            </h1>
            <p className="text-xs text-slate-400 mt-1">
              Official Nexsolia letterhead &amp; footer · Upgraded executive
              client layout · 2-Page A4 PDF export
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleNewInvoice}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 transition cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 text-[#02A5F2]" />
              New Invoice
            </button>
            <button
              type="button"
              onClick={handleDuplicate}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
              Duplicate
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-extrabold bg-[#0067E0] hover:bg-[#0284C7] text-white shadow-lg shadow-[#0067E0]/25 transition disabled:opacity-60 cursor-pointer"
            >
              {saving ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Save className="w-3.5 h-3.5" />
              )}
              {isNew ? "Save New Invoice" : "Save Changes"}
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-extrabold bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-600/25 transition cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              Print / Save PDF
            </button>
          </div>
        </div>

        {/* Toast / Error Alerts */}
        {toast && (
          <div className="no-print p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-semibold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {toast}
          </div>
        )}
        {error && (
          <div className="no-print p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs font-semibold flex items-center justify-between">
            <span>{error}</span>
            <button
              type="button"
              onClick={() => setError(null)}
              className="p-1 hover:text-white"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Saved Invoices Quick Switcher Strip */}
        <div className="no-print flex items-center gap-2 overflow-x-auto pb-1">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 shrink-0 mr-1">
            Saved ({invoices.length}):
          </span>
          {invoices.map((inv) => {
            const active = !isNew && draft.id === inv.id;
            return (
              <button
                key={inv.id}
                type="button"
                onClick={() => handleSelectInvoice(inv)}
                className={`shrink-0 px-3 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                  active
                    ? "bg-[#0067E0]/20 text-[#58C4FF] border-[#02A5F2]/50"
                    : "bg-[#0a192f] text-slate-300 border-slate-800 hover:border-slate-600"
                }`}
              >
                <span className="font-mono font-bold mr-1.5">
                  {inv.invoice_no}
                </span>
                <span className="text-slate-400">· {inv.client_name}</span>
              </button>
            );
          })}
        </div>

        {/* Main Split Workspace: Left Editor (hidden on print) + Right Live A4 Preview */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* LEFT: Editor Controls */}
          <div className="no-print xl:col-span-5 rounded-2xl bg-[#0a192f] border border-slate-800 overflow-hidden shadow-xl">
            {/* Tabs */}
            <div className="grid grid-cols-3 border-b border-slate-800 bg-slate-900/60">
              <button
                type="button"
                onClick={() => setActiveTab("client")}
                className={`py-3 text-xs font-bold flex items-center justify-center gap-1.5 border-b-2 transition cursor-pointer ${
                  activeTab === "client"
                    ? "border-[#02A5F2] text-[#02A5F2] bg-[#0a192f]"
                    : "border-transparent text-slate-400 hover:text-white"
                }`}
              >
                <User className="w-3.5 h-3.5" />
                Client &amp; Info
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("items")}
                className={`py-3 text-xs font-bold flex items-center justify-center gap-1.5 border-b-2 transition cursor-pointer ${
                  activeTab === "items"
                    ? "border-[#02A5F2] text-[#02A5F2] bg-[#0a192f]"
                    : "border-transparent text-slate-400 hover:text-white"
                }`}
              >
                <Package className="w-3.5 h-3.5" />
                Items ({draft.items.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("warranty")}
                className={`py-3 text-xs font-bold flex items-center justify-center gap-1.5 border-b-2 transition cursor-pointer ${
                  activeTab === "warranty"
                    ? "border-[#02A5F2] text-[#02A5F2] bg-[#0a192f]"
                    : "border-transparent text-slate-400 hover:text-white"
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                Warranty
              </button>
            </div>

            <div className="p-5 space-y-4 max-h-[78vh] overflow-y-auto">
              {/* TAB 1: CLIENT & METADATA */}
              {activeTab === "client" && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-400 uppercase mb-1">
                        Invoice No. *
                      </label>
                      <input
                        type="text"
                        value={draft.invoice_no}
                        onChange={(e) =>
                          setDraft({ ...draft, invoice_no: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs font-mono focus:outline-none focus:border-[#02A5F2]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-400 uppercase mb-1">
                        Invoice Date
                      </label>
                      <input
                        type="text"
                        value={draft.invoice_date}
                        onChange={(e) =>
                          setDraft({ ...draft, invoice_date: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs focus:outline-none focus:border-[#02A5F2]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-400 uppercase mb-1">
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
                        className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs focus:outline-none focus:border-[#02A5F2]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-400 uppercase mb-1">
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
                        className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs focus:outline-none focus:border-[#02A5F2]"
                      >
                        <option value="unpaid">Due / Unpaid</option>
                        <option value="partial">Partial Paid</option>
                        <option value="paid">Paid</option>
                      </select>
                    </div>
                  </div>

                  <hr className="border-slate-800" />

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-400 uppercase mb-1">
                        Client Name *
                      </label>
                      <input
                        type="text"
                        value={draft.client_name}
                        onChange={(e) =>
                          setDraft({ ...draft, client_name: e.target.value })
                        }
                        placeholder="e.g., Symum Razu"
                        className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs focus:outline-none focus:border-[#02A5F2]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-400 uppercase mb-1">
                        Organization / Company
                      </label>
                      <input
                        type="text"
                        value={draft.client_org}
                        onChange={(e) =>
                          setDraft({ ...draft, client_org: e.target.value })
                        }
                        placeholder="e.g., Reliance Universal School"
                        className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs focus:outline-none focus:border-[#02A5F2]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-400 uppercase mb-1">
                        Mobile Number
                      </label>
                      <input
                        type="text"
                        value={draft.client_mobile}
                        onChange={(e) =>
                          setDraft({ ...draft, client_mobile: e.target.value })
                        }
                        placeholder="017XXXXXXXX"
                        className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs focus:outline-none focus:border-[#02A5F2]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-400 uppercase mb-1">
                        Client Email (Optional)
                      </label>
                      <input
                        type="email"
                        value={draft.client_email}
                        onChange={(e) =>
                          setDraft({ ...draft, client_email: e.target.value })
                        }
                        placeholder="client@example.com"
                        className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs focus:outline-none focus:border-[#02A5F2]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-400 uppercase mb-1">
                      Client Address
                    </label>
                    <textarea
                      rows={2}
                      value={draft.client_address}
                      onChange={(e) =>
                        setDraft({ ...draft, client_address: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs focus:outline-none focus:border-[#02A5F2]"
                    />
                  </div>

                  {!isNew && draft.id > 0 && (
                    <div className="pt-2 border-t border-slate-800 flex justify-end">
                      <button
                        type="button"
                        onClick={handleDelete}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-rose-400 hover:bg-rose-500/10 border border-rose-500/20 transition cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Delete Invoice
                      </button>
                    </div>
                  )}
                </>
              )}

              {/* TAB 2: LINE ITEMS & PRICING */}
              {activeTab === "items" && (
                <>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setCatalogOpen((v) => !v)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-[#0067E0]/20 text-[#58C4FF] border border-[#02A5F2]/30 hover:bg-[#0067E0]/30 transition cursor-pointer"
                    >
                      <Search className="w-3.5 h-3.5" />
                      Add from Product Catalog
                    </button>
                    <button
                      type="button"
                      onClick={addCustomItem}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-slate-800 text-slate-200 border border-slate-700 hover:bg-slate-700 transition cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Custom Item
                    </button>
                  </div>

                  {/* Product Catalog Quick Picker */}
                  {catalogOpen && (
                    <div className="rounded-xl bg-slate-900 border border-[#02A5F2]/40 p-3 space-y-2">
                      <div className="flex items-center gap-2">
                        <Search className="w-3.5 h-3.5 text-slate-400" />
                        <input
                          type="text"
                          value={catalogSearch}
                          onChange={(e) => setCatalogSearch(e.target.value)}
                          placeholder="Search Aqara products by name or SKU..."
                          className="flex-1 bg-transparent text-xs text-white focus:outline-none"
                          autoFocus
                        />
                        <button
                          type="button"
                          onClick={() => setCatalogOpen(false)}
                          className="text-slate-400 hover:text-white"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="max-h-48 overflow-y-auto divide-y divide-slate-800">
                        {loadingCatalog ? (
                          <div className="py-4 text-center text-xs text-slate-400">
                            Loading catalog...
                          </div>
                        ) : (
                          filteredCatalog.slice(0, 20).map((p) => (
                            <button
                              key={p.id}
                              type="button"
                              onClick={() => addCatalogProduct(p)}
                              className="w-full py-2 px-1.5 flex items-center gap-2.5 text-left hover:bg-slate-800/80 rounded-lg transition cursor-pointer"
                            >
                              {p.primary_image && (
                                <img
                                  src={p.primary_image}
                                  alt={p.name}
                                  className="w-8 h-8 rounded object-contain bg-white p-0.5 shrink-0"
                                />
                              )}
                              <div className="flex-1 min-w-0">
                                <div className="text-xs font-semibold text-white truncate">
                                  {p.name}
                                </div>
                                <div className="text-[10px] text-slate-400">
                                  {p.price > 0
                                    ? `৳ ${p.price.toLocaleString()}`
                                    : "Price upon request (editable)"}
                                </div>
                              </div>
                            </button>
                          ))
                        )}
                      </div>
                    </div>
                  )}

                  {/* Line Items List */}
                  <div className="space-y-3">
                    {draft.items.map((item, idx) => (
                      <div
                        key={item.id || idx}
                        className="rounded-xl bg-slate-900/80 border border-slate-800 p-3 space-y-2.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-[#02A5F2]">
                            Item #{idx + 1}
                          </span>
                          <button
                            type="button"
                            onClick={() => removeItem(idx)}
                            className="text-rose-400 hover:text-rose-300 p-1 cursor-pointer"
                            title="Remove item"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <input
                          type="text"
                          value={item.name}
                          onChange={(e) =>
                            updateItem(idx, { name: e.target.value })
                          }
                          placeholder="Item name"
                          className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs font-semibold focus:outline-none focus:border-[#02A5F2]"
                        />

                        <textarea
                          rows={2}
                          value={item.description}
                          onChange={(e) =>
                            updateItem(idx, { description: e.target.value })
                          }
                          placeholder="Description"
                          className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-slate-200 text-xs focus:outline-none focus:border-[#02A5F2]"
                        />

                        <div className="grid grid-cols-3 gap-2">
                          <div>
                            <label className="block text-[10px] text-slate-400 mb-0.5">
                              Qty
                            </label>
                            <input
                              type="number"
                              min={1}
                              value={item.qty}
                              onChange={(e) =>
                                updateItem(idx, {
                                  qty: Math.max(1, Number(e.target.value) || 1),
                                })
                              }
                              className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs focus:outline-none focus:border-[#02A5F2]"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] text-slate-400 mb-0.5">
                              Unit Price (৳)
                            </label>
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
                              className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs focus:outline-none focus:border-[#02A5F2]"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] text-slate-400 mb-0.5">
                              Picture
                            </label>
                            <label className="w-full px-2 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] text-slate-200 flex items-center justify-center gap-1 cursor-pointer">
                              {uploadingIdx === idx ? (
                                <Loader2 className="w-3 h-3 animate-spin" />
                              ) : (
                                <Upload className="w-3 h-3" />
                              )}
                              <span>{item.image ? "Change" : "Upload"}</span>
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
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Discount & VAT */}
                  <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-800">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-400 uppercase mb-1">
                        Discount (৳)
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={draft.discount}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            discount: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                        className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs focus:outline-none focus:border-[#02A5F2]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-400 uppercase mb-1">
                        VAT (%)
                      </label>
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
                        className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs focus:outline-none focus:border-[#02A5F2]"
                      />
                    </div>
                  </div>
                </>
              )}

              {/* TAB 3: WARRANTY & POLICY */}
              {activeTab === "warranty" && (
                <>
                  <label className="flex items-center justify-between p-3 rounded-xl bg-slate-900 border border-slate-800 cursor-pointer">
                    <div>
                      <div className="text-xs font-bold text-white">
                        Include Page 2: Warranty &amp; Service Policy
                      </div>
                      <div className="text-[11px] text-slate-400">
                        Prints official 2-page document with letterhead &amp;
                        footer
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={draft.include_policy_page}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          include_policy_page: e.target.checked,
                        })
                      }
                      className="w-4 h-4 accent-[#02A5F2]"
                    />
                  </label>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-400 uppercase mb-1.5">
                      Invoice Notes (one per line)
                    </label>
                    <textarea
                      rows={2}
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
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs focus:outline-none focus:border-[#02A5F2]"
                    />
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-[11px] font-bold text-slate-400 uppercase">
                        Product Warranty Coverage (Page 2)
                      </label>
                      <button
                        type="button"
                        onClick={() =>
                          setDraft({
                            ...draft,
                            product_warranty_items: [
                              ...draft.product_warranty_items,
                              {
                                title: "Product",
                                text: "3 Years official warranty from the date of invoice.",
                              },
                            ],
                          })
                        }
                        className="text-[11px] font-bold text-[#02A5F2] hover:underline cursor-pointer"
                      >
                        + Add Row
                      </button>
                    </div>
                    {draft.product_warranty_items.map((w, idx) => (
                      <div
                        key={idx}
                        className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 space-y-1.5"
                      >
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={w.title}
                            onChange={(e) => {
                              const next = [...draft.product_warranty_items];
                              next[idx] = { ...w, title: e.target.value };
                              setDraft({
                                ...draft,
                                product_warranty_items: next,
                              });
                            }}
                            className="flex-1 px-2 py-1 rounded bg-slate-950 border border-slate-700 text-xs font-bold text-white"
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
                            className="text-rose-400 p-1 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <textarea
                          rows={2}
                          value={w.text}
                          onChange={(e) => {
                            const next = [...draft.product_warranty_items];
                            next[idx] = { ...w, text: e.target.value };
                            setDraft({
                              ...draft,
                              product_warranty_items: next,
                            });
                          }}
                          className="w-full px-2 py-1 rounded bg-slate-950 border border-slate-700 text-xs text-slate-200"
                        />
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>

          {/* RIGHT: Live 2-Page A4 Invoice Preview (Becomes full-page print output) */}
          <div className="xl:col-span-7 print:col-span-12">
            <div className="no-print mb-2 flex items-center justify-between text-xs text-slate-400">
              <span>Live A4 Preview (Page 1 &amp; Page 2)</span>
              <span>Click &ldquo;Print / Save PDF&rdquo; to export</span>
            </div>
            <div className="overflow-x-auto pb-4 print:overflow-visible print:pb-0">
              <InvoiceDocument invoice={draft} />
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
