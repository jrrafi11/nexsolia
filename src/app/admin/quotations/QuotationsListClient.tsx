"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  FileText,
  Plus,
  Search,
  Printer,
  Pencil,
  Trash2,
  FileCheck2,
  ExternalLink,
  Loader2,
  CheckCircle2,
} from "lucide-react";
import type { QuotationRecord, QuotationStatus } from "@/lib/erp-types";

const STATUS_BADGE: Record<QuotationStatus, string> = {
  draft: "bg-slate-500/15 text-slate-300 border-slate-500/30",
  sent: "bg-blue-500/15 text-blue-300 border-blue-500/30",
  revised: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  accepted: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  rejected: "bg-rose-500/15 text-rose-300 border-rose-500/30",
  expired: "bg-zinc-500/15 text-zinc-400 border-zinc-500/30",
  converted: "bg-purple-500/15 text-purple-300 border-purple-500/30",
};

const STATUS_OPTIONS: Array<{ value: "all" | QuotationStatus; label: string }> = [
  { value: "all", label: "All" },
  { value: "draft", label: "Draft" },
  { value: "sent", label: "Sent" },
  { value: "revised", label: "Revised" },
  { value: "accepted", label: "Accepted" },
  { value: "converted", label: "Converted" },
  { value: "rejected", label: "Rejected" },
];

export default function QuotationsListClient({
  initialQuotations,
}: {
  initialQuotations: QuotationRecord[];
}) {
  const router = useRouter();
  const [quotations, setQuotations] = useState<QuotationRecord[]>(initialQuotations);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | QuotationStatus>("all");
  const [busyId, setBusyId] = useState<number | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return quotations.filter((item) => {
      if (statusFilter !== "all" && item.status !== statusFilter) return false;
      if (!q) return true;
      return (
        item.quote_no.toLowerCase().includes(q) ||
        item.client_name.toLowerCase().includes(q) ||
        item.client_org.toLowerCase().includes(q) ||
        item.client_mobile.toLowerCase().includes(q)
      );
    });
  }, [quotations, query, statusFilter]);

  const kpis = useMemo(() => {
    const totalCount = quotations.length;
    const activeValue = quotations
      .filter((q) => ["draft", "sent", "revised", "accepted"].includes(q.status))
      .reduce((sum, q) => sum + Number(q.grand_total || 0), 0);
    const convertedOrAccepted = quotations.filter((q) =>
      ["accepted", "converted"].includes(q.status)
    ).length;
    const convertedValue = quotations
      .filter((q) => q.status === "converted")
      .reduce((sum, q) => sum + Number(q.grand_total || 0), 0);
    return { totalCount, activeValue, convertedOrAccepted, convertedValue };
  }, [quotations]);

  const handleConvert = async (quote: QuotationRecord) => {
    if (quote.converted_invoice_id) {
      router.push(`/admin/invoices/${quote.converted_invoice_id}`);
      return;
    }
    setBusyId(quote.id);
    setError(null);
    try {
      const res = await fetch(`/api/admin/quotations/${quote.id}/convert`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to convert quotation");
      }
      setQuotations((prev) =>
        prev.map((item) =>
          item.id === quote.id
            ? { ...item, status: "converted", converted_invoice_id: data.invoice.id }
            : item
        )
      );
      setToast(`Converted ${quote.quote_no} to Invoice ${data.invoice.invoice_no}`);
      router.push(`/admin/invoices/${data.invoice.id}`);
    } catch (e: any) {
      setError(e?.message || "Failed to convert quotation");
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (quote: QuotationRecord) => {
    if (!confirm(`Delete quotation ${quote.quote_no}? This cannot be undone.`)) return;
    setBusyId(quote.id);
    setError(null);
    try {
      const res = await fetch(`/api/admin/quotations/${quote.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to delete quotation");
      }
      setQuotations((prev) => prev.filter((item) => item.id !== quote.id));
      setToast(`Deleted ${quote.quote_no}`);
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
            <FileText className="w-6 h-6 text-emerald-400" />
            Quotations Register
          </h1>
          <p className="text-sm text-slate-400 mt-0.5">
            Create itemized proposals with Nexsolia letterhead, print A4 PDFs, and convert directly into invoices.
          </p>
        </div>

        <Link
          href="/admin/quotations/new"
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors"
        >
          <Plus className="w-4 h-4" />
          New Quotation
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

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-800 bg-[#0d1d35] p-4">
          <div className="text-xs font-medium text-slate-400">Total Quotations</div>
          <div className="text-2xl font-bold text-white mt-1">{kpis.totalCount}</div>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-[#0d1d35] p-4">
          <div className="text-xs font-medium text-slate-400">Active Pipeline Value</div>
          <div className="text-2xl font-bold text-emerald-400 mt-1">
            ৳ {kpis.activeValue.toLocaleString("en-US")}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-[#0d1d35] p-4">
          <div className="text-xs font-medium text-slate-400">Accepted / Converted</div>
          <div className="text-2xl font-bold text-white mt-1">{kpis.convertedOrAccepted}</div>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-[#0d1d35] p-4">
          <div className="text-xs font-medium text-slate-400">Converted Revenue Value</div>
          <div className="text-2xl font-bold text-purple-300 mt-1">
            ৳ {kpis.convertedValue.toLocaleString("en-US")}
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-[#0d1d35] p-4">
        <div className="flex flex-wrap items-center gap-1.5">
          {STATUS_OPTIONS.map((opt) => (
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
            placeholder="Search quote #, client, mobile..."
            className="w-full rounded-xl border border-slate-700 bg-slate-900/80 pl-9 pr-3 py-2 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
          />
        </div>
      </div>

      {/* Register Table */}
      <div className="rounded-2xl border border-slate-800 bg-[#0d1d35] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-900/60 text-[11px] uppercase tracking-wider text-slate-400">
                <th className="py-3.5 px-4 font-semibold">Quotation #</th>
                <th className="py-3.5 px-4 font-semibold">Client / Organization</th>
                <th className="py-3.5 px-4 font-semibold">Issue / Valid Until</th>
                <th className="py-3.5 px-4 font-semibold">Items</th>
                <th className="py-3.5 px-4 font-semibold text-right">Total (BDT)</th>
                <th className="py-3.5 px-4 font-semibold">Status</th>
                <th className="py-3.5 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80 text-sm">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    No quotations match your filter.{" "}
                    <Link href="/admin/quotations/new" className="text-emerald-400 hover:underline">
                      Create your first quotation
                    </Link>
                    .
                  </td>
                </tr>
              ) : (
                filtered.map((q) => (
                  <tr key={q.id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <Link
                        href={`/admin/quotations/${q.id}`}
                        className="font-mono font-semibold text-emerald-400 hover:underline"
                      >
                        {q.quote_no}
                      </Link>
                      {q.lead_id && (
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          Lead #{q.lead_id}
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-medium text-white">{q.client_name || "—"}</div>
                      <div className="text-xs text-slate-400">
                        {[q.client_org, q.client_mobile].filter(Boolean).join(" · ") || "No org/phone"}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap text-xs text-slate-300">
                      <div>Issued: {q.issue_date}</div>
                      <div className="text-slate-500">Valid: {q.valid_until || "—"}</div>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap text-xs text-slate-300">
                      {q.items?.length || 0} line(s)
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap text-right font-semibold text-white">
                      ৳ {Number(q.grand_total || 0).toLocaleString("en-US")}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full border text-[11px] font-semibold uppercase ${
                          STATUS_BADGE[q.status] || STATUS_BADGE.draft
                        }`}
                      >
                        {q.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap text-right">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        {q.converted_invoice_id ? (
                          <Link
                            href={`/admin/invoices/${q.converted_invoice_id}`}
                            title="Open Converted Invoice"
                            className="inline-flex items-center gap-1 rounded-lg border border-purple-500/40 bg-purple-500/15 px-2.5 py-1 text-xs font-medium text-purple-200 hover:bg-purple-500/25"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            Invoice
                          </Link>
                        ) : (
                          <button
                            type="button"
                            disabled={busyId === q.id}
                            onClick={() => handleConvert(q)}
                            title="Convert to Invoice"
                            className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-1 text-xs font-medium text-emerald-200 hover:bg-emerald-500/25 disabled:opacity-50 cursor-pointer"
                          >
                            {busyId === q.id ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <FileCheck2 className="w-3.5 h-3.5" />
                            )}
                            To Invoice
                          </button>
                        )}
                        <Link
                          href={`/admin/quotations/${q.id}`}
                          title="Edit Quotation"
                          className="p-1.5 rounded-lg border border-slate-700 bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </Link>
                        <Link
                          href={`/admin/quotations/${q.id}/print`}
                          target="_blank"
                          title="Print / Save PDF"
                          className="p-1.5 rounded-lg border border-slate-700 bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700"
                        >
                          <Printer className="w-3.5 h-3.5" />
                        </Link>
                        <button
                          type="button"
                          disabled={busyId === q.id}
                          onClick={() => handleDelete(q)}
                          title="Delete Quotation"
                          className="p-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20 disabled:opacity-50 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
