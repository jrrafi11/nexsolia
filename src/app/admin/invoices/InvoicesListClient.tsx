"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  FileSpreadsheet,
  Plus,
  Search,
  Printer,
  Pencil,
  Trash2,
  Box,
  CheckCircle2,
} from "lucide-react";
import { computeDocumentFinancials, type InvoiceRecord } from "@/lib/erp-types";

const STATUS_BADGE: Record<InvoiceRecord["payment_status"], string> = {
  paid: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  partial: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  unpaid: "bg-rose-500/15 text-rose-300 border-rose-500/30",
};

export default function InvoicesListClient({
  initialInvoices,
}: {
  initialInvoices: InvoiceRecord[];
}) {
  const [invoices, setInvoices] = useState<InvoiceRecord[]>(initialInvoices);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "paid" | "partial" | "unpaid">("all");
  const [busyId, setBusyId] = useState<number | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const enriched = useMemo(() => {
    return invoices.map((inv) => {
      const fin = computeDocumentFinancials({
        items: inv.items || [],
        discount_type: inv.discount_type || "flat",
        discount_value: inv.discount || 0,
        vat_percent: inv.vat_percent || 0,
        amount_paid: inv.amount_paid || 0,
      });
      return { inv, fin };
    });
  }, [invoices]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return enriched.filter(({ inv }) => {
      if (statusFilter !== "all" && inv.payment_status !== statusFilter) return false;
      if (!q) return true;
      return (
        inv.invoice_no.toLowerCase().includes(q) ||
        inv.client_name.toLowerCase().includes(q) ||
        inv.client_org.toLowerCase().includes(q) ||
        inv.client_mobile.toLowerCase().includes(q)
      );
    });
  }, [enriched, query, statusFilter]);

  const kpis = useMemo(() => {
    let totalBilled = 0;
    let totalCollected = 0;
    let totalReceivable = 0;
    let paidCount = 0;

    for (const { inv, fin } of enriched) {
      totalBilled += fin.grandTotal;
      const paid = inv.payment_status === "paid" && fin.amountPaid === 0
        ? fin.grandTotal
        : fin.amountPaid;
      totalCollected += paid;
      const due = Math.max(0, fin.grandTotal - paid);
      totalReceivable += due;
      if (inv.payment_status === "paid") paidCount += 1;
    }

    return { totalBilled, totalCollected, totalReceivable, paidCount };
  }, [enriched]);

  const handleDelete = async (inv: InvoiceRecord) => {
    if (!confirm(`Delete invoice ${inv.invoice_no}? This cannot be undone.`)) return;
    setBusyId(inv.id);
    setError(null);
    try {
      const res = await fetch(`/api/admin/invoices/${inv.id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to delete invoice");
      }
      setInvoices((prev) => prev.filter((item) => item.id !== inv.id));
      setToast(`Deleted invoice ${inv.invoice_no}`);
    } catch (e: any) {
      setError(e?.message || "Delete failed");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2.5">
            <FileSpreadsheet className="w-6 h-6 text-emerald-400" />
            Invoices &amp; Receivables Register
          </h1>
          <p className="text-sm text-slate-400 mt-0.5">
            Track client billing, payment ledger installments, inventory deductions, and A4 PDF invoices.
          </p>
        </div>

        <Link
          href="/admin/invoices/new"
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors"
        >
          <Plus className="w-4 h-4" />
          New Invoice
        </Link>
      </div>

      {toast && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-sm text-emerald-200 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-sm text-rose-200">
          {error}
        </div>
      )}

      {/* Receivables KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-800 bg-[#0d1d35] p-4">
          <div className="text-xs font-medium text-slate-400">Total Billed ({invoices.length})</div>
          <div className="text-2xl font-bold text-white mt-1">
            ৳ {kpis.totalBilled.toLocaleString("en-US")}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-[#0d1d35] p-4">
          <div className="text-xs font-medium text-slate-400">Collected Cash / Bank</div>
          <div className="text-2xl font-bold text-emerald-400 mt-1">
            ৳ {kpis.totalCollected.toLocaleString("en-US")}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-[#0d1d35] p-4">
          <div className="text-xs font-medium text-slate-400">Outstanding Receivables</div>
          <div className="text-2xl font-bold text-amber-400 mt-1">
            ৳ {kpis.totalReceivable.toLocaleString("en-US")}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-[#0d1d35] p-4">
          <div className="text-xs font-medium text-slate-400">Fully Settled Invoices</div>
          <div className="text-2xl font-bold text-white mt-1">
            {kpis.paidCount} / {invoices.length}
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-[#0d1d35] p-4">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { value: "all", label: "All Invoices" },
              { value: "unpaid", label: "Unpaid" },
              { value: "partial", label: "Partial" },
              { value: "paid", label: "Paid" },
            ] as const
          ).map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setStatusFilter(opt.value)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                statusFilter === opt.value
                  ? "bg-emerald-600 text-white"
                  : "bg-slate-800/70 text-slate-300 hover:bg-slate-800"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search invoice #, client, mobile..."
            className="w-full rounded-xl border border-slate-700 bg-slate-900/80 pl-9 pr-3 py-2 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
          />
        </div>
      </div>

      {/* Invoices Register Table */}
      <div className="rounded-2xl border border-slate-800 bg-[#0d1d35] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-900/60 text-[11px] uppercase tracking-wider text-slate-400">
                <th className="py-3.5 px-4 font-semibold">Invoice #</th>
                <th className="py-3.5 px-4 font-semibold">Client / Organization</th>
                <th className="py-3.5 px-4 font-semibold">Dates</th>
                <th className="py-3.5 px-4 font-semibold text-right">Billed (BDT)</th>
                <th className="py-3.5 px-4 font-semibold text-right">Paid / Balance</th>
                <th className="py-3.5 px-4 font-semibold">Status &amp; Stock</th>
                <th className="py-3.5 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80 text-sm">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    No invoices found.{" "}
                    <Link href="/admin/invoices/new" className="text-emerald-400 hover:underline">
                      Create an invoice
                    </Link>
                    .
                  </td>
                </tr>
              ) : (
                filtered.map(({ inv, fin }) => {
                  const effectivePaid =
                    inv.payment_status === "paid" && fin.amountPaid === 0
                      ? fin.grandTotal
                      : fin.amountPaid;
                  const effectiveDue = Math.max(0, fin.grandTotal - effectivePaid);
                  return (
                    <tr key={inv.id} className="hover:bg-slate-800/30 transition-colors">
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <Link
                          href={`/admin/invoices/${inv.id}`}
                          className="font-mono font-semibold text-emerald-400 hover:underline"
                        >
                          {inv.invoice_no}
                        </Link>
                        {inv.quotation_id && (
                          <div className="text-[11px] text-slate-500 mt-0.5">
                            From Quote #{inv.quotation_id}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-medium text-white">{inv.client_name}</div>
                        <div className="text-xs text-slate-400">
                          {[inv.client_org, inv.client_mobile].filter(Boolean).join(" · ") ||
                            "No org/phone"}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap text-xs text-slate-300">
                        <div>Issued: {inv.invoice_date}</div>
                        <div className="text-slate-500">Due: {inv.due_date || inv.invoice_date}</div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap text-right font-semibold text-white">
                        ৳ {fin.grandTotal.toLocaleString("en-US")}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap text-right text-xs">
                        <div className="text-emerald-300">
                          Paid: ৳ {effectivePaid.toLocaleString("en-US")}
                        </div>
                        <div
                          className={
                            effectiveDue > 0 ? "text-amber-300 font-medium" : "text-slate-500"
                          }
                        >
                          Due: ৳ {effectiveDue.toLocaleString("en-US")}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="flex flex-col items-start gap-1">
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full border text-[11px] font-semibold uppercase ${
                              STATUS_BADGE[inv.payment_status] || STATUS_BADGE.unpaid
                            }`}
                          >
                            {inv.payment_status}
                          </span>
                          {inv.stock_deducted && (
                            <span className="inline-flex items-center gap-1 text-[10px] text-cyan-300">
                              <Box className="w-3 h-3" />
                              Stock deducted
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap text-right">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <Link
                            href={`/admin/invoices/${inv.id}`}
                            title="Open Editor & Payment Ledger"
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-200 hover:bg-slate-700"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            Manage
                          </Link>
                          <Link
                            href={`/admin/invoices/${inv.id}/print`}
                            target="_blank"
                            title="Print / Save PDF"
                            className="p-1.5 rounded-lg border border-slate-700 bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700"
                          >
                            <Printer className="w-3.5 h-3.5" />
                          </Link>
                          <button
                            type="button"
                            disabled={busyId === inv.id}
                            onClick={() => handleDelete(inv)}
                            title="Delete Invoice"
                            className="p-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20 disabled:opacity-50 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
