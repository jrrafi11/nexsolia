"use client";

import React, { useState } from "react";
import {
  ShieldCheck,
  Plus,
  Save,
  Trash2,
  Star,
  CheckCircle2,
  Loader2,
  BookOpen,
} from "lucide-react";
import type { PolicyTemplateRecord } from "@/lib/erp-types";

export default function PoliciesClient({
  initialPolicies,
}: {
  initialPolicies: PolicyTemplateRecord[];
}) {
  const [policies, setPolicies] = useState<PolicyTemplateRecord[]>(initialPolicies);
  const [draft, setDraft] = useState<PolicyTemplateRecord>(initialPolicies[0]);
  const [isNew, setIsNew] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const showToast = (m: string) => {
    setToast(m);
    setTimeout(() => setToast(null), 3200);
  };

  const handleNew = () => {
    setDraft({
      id: 0,
      code: `POL-${String(policies.length + 1).padStart(3, "0")}`,
      name: "New Warranty & Service Policy",
      division_subtitle: "Nexsolia — Smart Solutions",
      applies_to: "both",
      is_default: false,
      page1_warranty_summary: [
        {
          coverage: "Hardware & Devices",
          period: "3 Years Official Warranty",
          charge: "Refer to accompanying Policy Document",
        },
      ],
      page1_notes: [
        "Prices are per unit and exclude VAT unless stated otherwise.",
      ],
      page2_heading: "Warranty & Service Policy",
      product_warranty_items: [
        {
          title: "Smart Hardware",
          text: "3 Years official warranty from the date of invoice.",
        },
      ],
      service_warranty_items: [
        {
          title: "Year 1 (After Installation)",
          text: "100% Free service warranty.",
        },
      ],
      hardware_policy_items: [
        {
          title: "Manufacturing Defects (Covered)",
          text: "Internal hardware defects under normal usage are repaired or replaced free of cost.",
        },
      ],
      customer_sig_note: "Received goods in good condition",
      auth_sig_note: "Smart Home Automation — Security Solution",
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });
    setIsNew(true);
    setError(null);
  };

  const handleSave = async () => {
    if (!draft.name.trim()) {
      setError("Policy template name is required.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const url =
        isNew || !draft.id
          ? "/api/admin/policies"
          : `/api/admin/policies/${draft.id}`;
      const res = await fetch(url, {
        method: isNew || !draft.id ? "POST" : "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draft),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || "Save failed");

      const saved: PolicyTemplateRecord = data.policy;
      setDraft(saved);
      setIsNew(false);
      setPolicies((prev) => {
        const updated = isNew
          ? [...prev, saved]
          : prev.map((p) => (p.id === saved.id ? saved : p));
        return saved.is_default
          ? updated.map((p) => (p.id === saved.id ? p : { ...p, is_default: false }))
          : updated;
      });
      showToast("Default policy template saved!");
    } catch (err: any) {
      setError(err?.message || "Failed to save policy");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (isNew || !draft.id || policies.length <= 1) return;
    if (!window.confirm(`Delete policy template "${draft.name}"?`)) return;
    try {
      await fetch(`/api/admin/policies/${draft.id}`, { method: "DELETE" });
      const rem = policies.filter((p) => p.id !== draft.id);
      setPolicies(rem);
      setDraft(rem[0]);
      setIsNew(false);
      showToast("Policy template deleted.");
    } catch {}
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
            <ShieldCheck className="w-6 h-6 text-[#02A5F2]" />
            Default Policy &amp; Warranty Templates
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Configure reusable Page 1 Coverage Summaries &amp; Page 2 Policy Documents for Quotations &amp; Invoices
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleNew}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 cursor-pointer"
          >
            <Plus className="w-4 h-4 text-[#02A5F2]" />
            New Policy
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-extrabold bg-[#0067E0] hover:bg-[#0284C7] text-white shadow-lg shadow-[#0067E0]/25 cursor-pointer"
          >
            {saving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            Save Template
          </button>
        </div>
      </div>

      {toast && (
        <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          {toast}
        </div>
      )}
      {error && (
        <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs font-semibold">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Template List */}
        <aside className="lg:col-span-4 rounded-2xl bg-[#0a192f] border border-slate-800 overflow-hidden shadow-lg">
          <div className="px-4 py-3 border-b border-slate-800 bg-slate-900/50 text-xs font-extrabold uppercase tracking-wider text-slate-300">
            Saved Templates ({policies.length})
          </div>
          <div className="divide-y divide-slate-800/80">
            {policies.map((p) => {
              const active = !isNew && draft.id === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setDraft(JSON.parse(JSON.stringify(p)));
                    setIsNew(false);
                  }}
                  className={`w-full text-left p-4 transition cursor-pointer ${
                    active
                      ? "bg-[#0067E0]/15 border-l-2 border-l-[#02A5F2]"
                      : "hover:bg-slate-800/40"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-bold text-[#58C4FF]">
                      {p.code}
                    </span>
                    {p.is_default && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-300 border border-amber-500/30">
                        <Star className="w-2.5 h-2.5 fill-amber-300" />
                        Default
                      </span>
                    )}
                  </div>
                  <div className="text-xs font-bold text-white mt-1">{p.name}</div>
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    {p.division_subtitle} · Applies to {p.applies_to}
                  </div>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Right: Structured Policy Editor */}
        <div className="lg:col-span-8 rounded-2xl bg-[#0a192f] border border-slate-800 p-5 space-y-6 shadow-xl text-xs">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-800">
            <div className="flex items-center gap-3">
              <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200 font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.is_default}
                  onChange={(e) =>
                    setDraft({ ...draft, is_default: e.target.checked })
                  }
                  className="accent-amber-400"
                />
                Set as Default Template for New Documents
              </label>
            </div>
            {!isNew && policies.length > 1 && (
              <button
                type="button"
                onClick={handleDelete}
                className="inline-flex items-center gap-1 text-rose-400 hover:text-rose-300 font-semibold cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" /> Delete Template
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-400 font-semibold mb-1">
                Template Name *
              </label>
              <input
                type="text"
                value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-semibold"
              />
            </div>
            <div>
              <label className="block text-slate-400 font-semibold mb-1">
                Template Code
              </label>
              <input
                type="text"
                value={draft.code}
                onChange={(e) => setDraft({ ...draft, code: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono"
              />
            </div>
            <div>
              <label className="block text-slate-400 font-semibold mb-1">
                Division Subtitle
              </label>
              <input
                type="text"
                value={draft.division_subtitle}
                onChange={(e) =>
                  setDraft({ ...draft, division_subtitle: e.target.value })
                }
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
              />
            </div>
            <div>
              <label className="block text-slate-400 font-semibold mb-1">
                Page 2 Main Heading
              </label>
              <input
                type="text"
                value={draft.page2_heading}
                onChange={(e) =>
                  setDraft({ ...draft, page2_heading: e.target.value })
                }
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
              />
            </div>
          </div>

          {/* Page 1 Notes */}
          <div>
            <label className="block text-slate-400 font-semibold mb-1">
              Default Page 1 Notes (one per line)
            </label>
            <textarea
              rows={2}
              value={draft.page1_notes.join("\n")}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  page1_notes: e.target.value
                    .split("\n")
                    .map((s) => s.trim())
                    .filter(Boolean),
                })
              }
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-slate-200"
            />
          </div>

          {/* Product Warranty Coverage & Service Plan */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-3.5 rounded-xl bg-slate-900/50 border border-slate-800 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="font-extrabold uppercase tracking-wider text-[#58C4FF]">
                  Product Warranty Coverage
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setDraft({
                      ...draft,
                      product_warranty_items: [
                        ...draft.product_warranty_items,
                        { title: "Device", text: "3 Years official warranty." },
                      ],
                    })
                  }
                  className="text-[#02A5F2] font-bold cursor-pointer"
                >
                  + Add
                </button>
              </div>
              {draft.product_warranty_items.map((w, idx) => (
                <div key={idx} className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 space-y-1.5">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={w.title}
                      onChange={(e) => {
                        const next = [...draft.product_warranty_items];
                        next[idx] = { ...w, title: e.target.value };
                        setDraft({ ...draft, product_warranty_items: next });
                      }}
                      className="flex-1 px-2 py-1 rounded bg-slate-900 border border-slate-700 text-white font-bold"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setDraft({
                          ...draft,
                          product_warranty_items:
                            draft.product_warranty_items.filter((_, i) => i !== idx),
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
                      const next = [...draft.product_warranty_items];
                      next[idx] = { ...w, text: e.target.value };
                      setDraft({ ...draft, product_warranty_items: next });
                    }}
                    className="w-full px-2 py-1 rounded bg-slate-900 border border-slate-800 text-slate-200"
                  />
                </div>
              ))}
            </div>

            <div className="p-3.5 rounded-xl bg-slate-900/50 border border-slate-800 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="font-extrabold uppercase tracking-wider text-[#58C4FF]">
                  Support &amp; Service Plan
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setDraft({
                      ...draft,
                      service_warranty_items: [
                        ...draft.service_warranty_items,
                        { title: "Support", text: "Support plan terms." },
                      ],
                    })
                  }
                  className="text-[#02A5F2] font-bold cursor-pointer"
                >
                  + Add
                </button>
              </div>
              {draft.service_warranty_items.map((w, idx) => (
                <div key={idx} className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 space-y-1.5">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={w.title}
                      onChange={(e) => {
                        const next = [...draft.service_warranty_items];
                        next[idx] = { ...w, title: e.target.value };
                        setDraft({ ...draft, service_warranty_items: next });
                      }}
                      className="flex-1 px-2 py-1 rounded bg-slate-900 border border-slate-700 text-white font-bold"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setDraft({
                          ...draft,
                          service_warranty_items:
                            draft.service_warranty_items.filter((_, i) => i !== idx),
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
                      const next = [...draft.service_warranty_items];
                      next[idx] = { ...w, text: e.target.value };
                      setDraft({ ...draft, service_warranty_items: next });
                    }}
                    className="w-full px-2 py-1 rounded bg-slate-900 border border-slate-800 text-slate-200"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Hardware Policy Clauses */}
          <div className="p-3.5 rounded-xl bg-slate-900/50 border border-slate-800 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="font-extrabold uppercase tracking-wider text-[#58C4FF] flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5" />
                Hardware Warranty Policy Clauses
              </span>
              <button
                type="button"
                onClick={() =>
                  setDraft({
                    ...draft,
                    hardware_policy_items: [
                      ...draft.hardware_policy_items,
                      { title: "Clause", text: "Describe policy rule." },
                    ],
                  })
                }
                className="text-[#02A5F2] font-bold cursor-pointer"
              >
                + Add Clause
              </button>
            </div>
            {draft.hardware_policy_items.map((w, idx) => (
              <div key={idx} className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 space-y-1.5">
                <div className="flex items-center gap-2">
                  <span className="w-5 h-5 rounded bg-slate-800 text-slate-300 flex items-center justify-center font-bold">
                    {idx + 1}
                  </span>
                  <input
                    type="text"
                    value={w.title}
                    onChange={(e) => {
                      const next = [...draft.hardware_policy_items];
                      next[idx] = { ...w, title: e.target.value };
                      setDraft({ ...draft, hardware_policy_items: next });
                    }}
                    className="flex-1 px-2 py-1 rounded bg-slate-900 border border-slate-700 text-white font-bold"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        hardware_policy_items:
                          draft.hardware_policy_items.filter((_, i) => i !== idx),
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
                    const next = [...draft.hardware_policy_items];
                    next[idx] = { ...w, text: e.target.value };
                    setDraft({ ...draft, hardware_policy_items: next });
                  }}
                  className="w-full px-2 py-1 rounded bg-slate-900 border border-slate-800 text-slate-200"
                />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
