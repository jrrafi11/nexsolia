"use client";

import React, { useState, useMemo } from "react";
import {
  Wrench,
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  CheckCircle2,
  Loader2,
} from "lucide-react";
import type { ServiceRecord } from "@/lib/erp-types";

const CATEGORIES = [
  "All",
  "Installation",
  "Configuration",
  "Repositioning",
  "Site Survey",
  "AMC / Support",
  "Cabling",
];

const UNITS = [
  { value: "flat", label: "Flat / Job" },
  { value: "per_unit", label: "Per Unit" },
  { value: "per_point", label: "Per Point / Switch" },
  { value: "per_sqft", label: "Per Sq.Ft" },
];

export default function ServicesClient({
  initialServices,
}: {
  initialServices: ServiceRecord[];
}) {
  const [services, setServices] = useState<ServiceRecord[]>(initialServices);
  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState("All");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ServiceRecord | null>(null);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState({
    name: "",
    category: "Installation",
    description: "",
    default_rate: 0,
    unit: "flat",
    default_warranty_note: "",
    is_active: true,
  });

  const showToast = (m: string) => {
    setToast(m);
    setTimeout(() => setToast(null), 3000);
  };

  const filtered = useMemo(() => {
    return services.filter((s) => {
      if (catFilter !== "All" && s.category !== catFilter) return false;
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return (
        s.name.toLowerCase().includes(q) ||
        s.service_code.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q)
      );
    });
  }, [services, search, catFilter]);

  const openCreate = () => {
    setEditing(null);
    setForm({
      name: "",
      category: "Installation",
      description: "",
      default_rate: 2000,
      unit: "flat",
      default_warranty_note: "Year 1 free on-site service warranty",
      is_active: true,
    });
    setError(null);
    setModalOpen(true);
  };

  const openEdit = (s: ServiceRecord) => {
    setEditing(s);
    setForm({
      name: s.name,
      category: s.category,
      description: s.description,
      default_rate: s.default_rate,
      unit: s.unit,
      default_warranty_note: s.default_warranty_note,
      is_active: s.is_active,
    });
    setError(null);
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      setError("Service name is required.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const url = editing
        ? `/api/admin/services/${editing.id}`
        : "/api/admin/services";
      const res = await fetch(url, {
        method: editing ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || "Save failed");

      const saved: ServiceRecord = data.service;
      setServices((prev) =>
        editing
          ? prev.map((x) => (x.id === saved.id ? saved : x))
          : [...prev, saved]
      );
      setModalOpen(false);
      showToast(editing ? "Service updated!" : "New service created!");
    } catch (err: any) {
      setError(err?.message || "Failed to save service");
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (s: ServiceRecord) => {
    try {
      const res = await fetch(`/api/admin/services/${s.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_active: !s.is_active }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setServices((prev) =>
          prev.map((x) => (x.id === s.id ? data.service : x))
        );
      }
    } catch {}
  };

  const handleDelete = async (s: ServiceRecord) => {
    if (!window.confirm(`Delete service "${s.name}"?`)) return;
    try {
      const res = await fetch(`/api/admin/services/${s.id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Delete failed");
      setServices((prev) => prev.filter((x) => x.id !== s.id));
      showToast("Service removed.");
    } catch (err: any) {
      setError(err?.message || "Delete failed");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
            <Wrench className="w-6 h-6 text-[#02A5F2]" />
            Services &amp; Installation Catalog
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Standard engineering, installation, repositioning &amp; AMC rates insertable directly into Quotations &amp; Invoices
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-extrabold bg-[#0067E0] hover:bg-[#0284C7] text-white shadow-lg shadow-[#0067E0]/25 transition cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Add Service
        </button>
      </div>

      {toast && (
        <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          {toast}
        </div>
      )}

      {/* Search + Category Pills */}
      <div className="rounded-2xl bg-[#0a192f] border border-slate-800 p-4 space-y-3">
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search service code, name or scope..."
            className="w-full pl-10 pr-4 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-[#02A5F2]"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCatFilter(c)}
              className={`px-3 py-1 rounded-lg text-[11px] font-bold border transition cursor-pointer ${
                catFilter === c
                  ? "bg-[#0067E0]/20 text-[#58C4FF] border-[#02A5F2]/40"
                  : "bg-slate-900 text-slate-400 border-slate-800 hover:text-white"
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="rounded-2xl bg-[#0a192f] border border-slate-800 overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-950/60 border-b border-slate-800 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                <th className="py-3.5 px-4">Code</th>
                <th className="py-3.5 px-4">Service &amp; Scope Description</th>
                <th className="py-3.5 px-4">Category</th>
                <th className="py-3.5 px-4 text-right">Default Rate</th>
                <th className="py-3.5 px-4 text-center">Status</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80 text-xs">
              {filtered.map((s) => (
                <tr key={s.id} className="hover:bg-slate-900/40">
                  <td className="py-3.5 px-4 font-mono font-bold text-[#58C4FF] whitespace-nowrap">
                    {s.service_code}
                  </td>
                  <td className="py-3.5 px-4 max-w-md">
                    <div className="font-bold text-white text-sm">{s.name}</div>
                    <div className="text-slate-400 mt-0.5">{s.description}</div>
                    {s.default_warranty_note && (
                      <div className="text-[11px] text-emerald-400/90 mt-1">
                        ✓ {s.default_warranty_note}
                      </div>
                    )}
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="px-2.5 py-1 rounded-md bg-slate-800 text-slate-200 font-semibold text-[11px]">
                      {s.category}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono font-bold text-white whitespace-nowrap">
                    {s.default_rate > 0
                      ? `৳ ${s.default_rate.toLocaleString("en-US")}`
                      : "Complimentary (৳ 0)"}
                    <div className="text-[10px] text-slate-500 font-sans">
                      {UNITS.find((u) => u.value === s.unit)?.label || s.unit}
                    </div>
                  </td>
                  <td className="py-3.5 px-4 text-center">
                    <button
                      type="button"
                      onClick={() => toggleActive(s)}
                      className={`px-2.5 py-1 rounded-full text-[10px] font-bold border cursor-pointer ${
                        s.is_active
                          ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
                          : "bg-slate-800 text-slate-400 border-slate-700"
                      }`}
                    >
                      {s.is_active ? "Active" : "Inactive"}
                    </button>
                  </td>
                  <td className="py-3.5 px-4 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEdit(s)}
                        className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(s)}
                        className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-500/20 text-slate-400 hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add/Edit Service Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-2xl bg-[#0a192f] border border-slate-700 shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-white">
                {editing ? `Edit Service (${editing.service_code})` : "Create Service Item"}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-5 space-y-3.5 text-xs">
              {error && (
                <div className="p-2.5 rounded-lg bg-rose-500/15 border border-rose-500/30 text-rose-300">
                  {error}
                </div>
              )}
              <div>
                <label className="block text-slate-400 font-semibold mb-1">
                  Service Name *
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
                />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-400 font-semibold mb-1">
                    Category
                  </label>
                  <select
                    value={form.category}
                    onChange={(e) =>
                      setForm({ ...form, category: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
                  >
                    {CATEGORIES.filter((c) => c !== "All").map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-slate-400 font-semibold mb-1">
                    Default Rate (৳)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={form.default_rate}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        default_rate: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 font-semibold mb-1">
                    Billing Unit
                  </label>
                  <select
                    value={form.unit}
                    onChange={(e) => setForm({ ...form, unit: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
                  >
                    {UNITS.map((u) => (
                      <option key={u.value} value={u.value}>
                        {u.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-slate-400 font-semibold mb-1">
                  Scope / Description (appears on Quotation &amp; Invoice)
                </label>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-400 font-semibold mb-1">
                  Warranty / SLA Note
                </label>
                <input
                  type="text"
                  value={form.default_warranty_note}
                  onChange={(e) =>
                    setForm({ ...form, default_warranty_note: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
                />
              </div>
              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0067E0] text-white font-extrabold cursor-pointer"
                >
                  {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  {editing ? "Save Service" : "Create Service"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
