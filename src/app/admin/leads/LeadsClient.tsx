"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  Target,
  Plus,
  Search,
  LayoutGrid,
  List,
  Phone,
  Building2,
  Calendar,
  ArrowRight,
  CheckCircle2,
  X,
  MessageSquarePlus,
  FileSpreadsheet,
  Trash2,
  Loader2,
  TrendingUp,
} from "lucide-react";
import type {
  LeadRecord,
  LeadStage,
  LeadActivityEntry,
} from "@/lib/erp-types";

const STAGES: { key: LeadStage; label: string; color: string; pill: string }[] =
  [
    {
      key: "new",
      label: "New",
      color: "border-t-sky-500",
      pill: "bg-sky-500/15 text-sky-300 border-sky-500/30",
    },
    {
      key: "contacted",
      label: "Contacted",
      color: "border-t-indigo-500",
      pill: "bg-indigo-500/15 text-indigo-300 border-indigo-500/30",
    },
    {
      key: "site_survey",
      label: "Site Survey",
      color: "border-t-amber-500",
      pill: "bg-amber-500/15 text-amber-300 border-amber-500/30",
    },
    {
      key: "proposal_sent",
      label: "Proposal Sent",
      color: "border-t-purple-500",
      pill: "bg-purple-500/15 text-purple-300 border-purple-500/30",
    },
    {
      key: "negotiation",
      label: "Negotiation",
      color: "border-t-cyan-500",
      pill: "bg-cyan-500/15 text-cyan-300 border-cyan-500/30",
    },
    {
      key: "won",
      label: "Won",
      color: "border-t-emerald-500",
      pill: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
    },
    {
      key: "lost",
      label: "Lost",
      color: "border-t-rose-500",
      pill: "bg-rose-500/15 text-rose-300 border-rose-500/30",
    },
  ];

const SOURCES = [
  { value: "website_contact", label: "Website /contact" },
  { value: "whatsapp", label: "WhatsApp" },
  { value: "phone", label: "Phone Call" },
  { value: "referral", label: "Referral" },
  { value: "walk_in", label: "Walk-in / Visit" },
  { value: "manual", label: "Manual Entry" },
];

export default function LeadsClient({
  initialLeads,
}: {
  initialLeads: LeadRecord[];
}) {
  const [leads, setLeads] = useState<LeadRecord[]>(initialLeads);
  const [view, setView] = useState<"kanban" | "table">("kanban");
  const [search, setSearch] = useState("");
  const [stageFilter, setStageFilter] = useState<LeadStage | "all">("all");
  const [activeLead, setActiveLead] = useState<LeadRecord | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [activityNote, setActivityNote] = useState("");
  const [activityType, setActivityType] =
    useState<LeadActivityEntry["type"]>("call");

  const [newForm, setNewForm] = useState({
    name: "",
    organization: "",
    mobile: "",
    email: "",
    address: "",
    source: "whatsapp",
    stage: "new" as LeadStage,
    property_type: "Ready Apartment / Villa",
    estimated_budget: 0,
    next_followup_at: "",
    notes: "",
  });

  const showToast = (m: string) => {
    setToast(m);
    setTimeout(() => setToast(null), 3000);
  };

  const filteredLeads = useMemo(() => {
    return leads.filter((l) => {
      if (stageFilter !== "all" && l.stage !== stageFilter) return false;
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return (
        l.name.toLowerCase().includes(q) ||
        l.lead_code.toLowerCase().includes(q) ||
        l.mobile.toLowerCase().includes(q) ||
        l.organization.toLowerCase().includes(q)
      );
    });
  }, [leads, search, stageFilter]);

  const kpis = useMemo(() => {
    const newCount = leads.filter((l) => l.stage === "new").length;
    const active = leads.filter((l) => l.stage !== "won" && l.stage !== "lost");
    const pipelineValue = active.reduce(
      (s, l) => s + Number(l.estimated_budget || 0),
      0
    );
    const wonCount = leads.filter((l) => l.stage === "won").length;
    return {
      total: leads.length,
      newCount,
      pipelineValue,
      wonCount,
    };
  }, [leads]);

  const handleCreateLead = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newForm.name.trim() || !newForm.mobile.trim()) return;
    setSaving(true);
    try {
      const res = await fetch("/api/admin/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newForm),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setLeads((prev) => [data.lead, ...prev]);
        setCreateOpen(false);
        setNewForm({
          name: "",
          organization: "",
          mobile: "",
          email: "",
          address: "",
          source: "whatsapp",
          stage: "new",
          property_type: "Ready Apartment / Villa",
          estimated_budget: 0,
          next_followup_at: "",
          notes: "",
        });
        showToast(`Lead ${data.lead.lead_code} created!`);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateLead = async (
    id: number,
    patch: Partial<LeadRecord>,
    successMsg?: string
  ) => {
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/leads/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        const updated: LeadRecord = data.lead;
        setLeads((prev) => prev.map((x) => (x.id === id ? updated : x)));
        if (activeLead?.id === id) setActiveLead(updated);
        if (successMsg) showToast(successMsg);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleAddActivity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeLead || !activityNote.trim()) return;
    const entry: LeadActivityEntry = {
      id: `act-${Date.now()}`,
      type: activityType,
      message: activityNote.trim(),
      by: "Admin",
      at: new Date().toISOString(),
    };
    const nextLog = [entry, ...(activeLead.activity_log || [])];
    await handleUpdateLead(
      activeLead.id,
      { activity_log: nextLog },
      "Activity logged!"
    );
    setActivityNote("");
  };

  const handleDeleteLead = async (id: number) => {
    if (!window.confirm("Delete this lead permanently?")) return;
    const res = await fetch(`/api/admin/leads/${id}`, { method: "DELETE" });
    if (res.ok) {
      setLeads((prev) => prev.filter((l) => l.id !== id));
      if (activeLead?.id === id) setActiveLead(null);
      showToast("Lead removed.");
    }
  };

  const stageMeta = (key: LeadStage) =>
    STAGES.find((s) => s.key === key) || STAGES[0];

  return (
    <div className="space-y-5">
      {/* Top Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
            <Target className="w-6 h-6 text-[#02A5F2]" />
            CRM Leads &amp; Sales Pipeline
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Live storefront /contact consultation requests + direct phone/WhatsApp leads → 1-click Quotation conversion
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-xl bg-slate-900 p-1 border border-slate-800">
            <button
              type="button"
              onClick={() => setView("kanban")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                view === "kanban"
                  ? "bg-[#0067E0] text-white"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              Pipeline
            </button>
            <button
              type="button"
              onClick={() => setView("table")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                view === "table"
                  ? "bg-[#0067E0] text-white"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              <List className="w-3.5 h-3.5" />
              Table
            </button>
          </div>
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-extrabold bg-[#0067E0] hover:bg-[#0284C7] text-white shadow-lg shadow-[#0067E0]/25 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            New Lead
          </button>
        </div>
      </div>

      {toast && (
        <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          {toast}
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-[#0a192f] border border-slate-800 p-4">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Total Leads
          </div>
          <div className="text-2xl font-black text-white mt-1">{kpis.total}</div>
        </div>
        <div className="rounded-2xl bg-[#0a192f] border border-slate-800 p-4">
          <div className="text-[11px] font-bold uppercase tracking-wider text-sky-400">
            New Inquiries
          </div>
          <div className="text-2xl font-black text-white mt-1">
            {kpis.newCount}
          </div>
        </div>
        <div className="rounded-2xl bg-[#0a192f] border border-slate-800 p-4">
          <div className="text-[11px] font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1">
            <TrendingUp className="w-3.5 h-3.5" /> Open Pipeline Value
          </div>
          <div className="text-2xl font-black text-white mt-1 font-mono">
            ৳ {Math.round(kpis.pipelineValue).toLocaleString("en-US")}
          </div>
        </div>
        <div className="rounded-2xl bg-[#0a192f] border border-slate-800 p-4">
          <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">
            Won / Converted
          </div>
          <div className="text-2xl font-black text-emerald-400 mt-1">
            {kpis.wonCount}
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="rounded-2xl bg-[#0a192f] border border-slate-800 p-3.5 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-sm">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search lead code, name, company or phone..."
            className="w-full pl-9 pr-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-[#02A5F2]"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setStageFilter("all")}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
              stageFilter === "all"
                ? "bg-[#0067E0]/20 text-[#58C4FF] border-[#02A5F2]/40"
                : "bg-slate-900 text-slate-400 border-slate-800"
            }`}
          >
            All Stages
          </button>
          {STAGES.map((st) => (
            <button
              key={st.key}
              type="button"
              onClick={() => setStageFilter(st.key)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                stageFilter === st.key
                  ? st.pill
                  : "bg-slate-900 text-slate-400 border-slate-800 hover:text-white"
              }`}
            >
              {st.label}
            </button>
          ))}
        </div>
      </div>

      {/* VERTICAL SEQUENCE CARDS PIPELINE VIEW */}
      {view === "kanban" ? (
        <div className="space-y-4 pb-4">
          {STAGES.filter(
            (s) => stageFilter === "all" || s.key === stageFilter
          ).map((col) => {
            const colLeads = filteredLeads.filter((l) => l.stage === col.key);
            const colValue = colLeads.reduce(
              (sum, l) => sum + Number(l.estimated_budget || 0),
              0
            );
            return (
              <div
                key={col.key}
                className={`w-full rounded-2xl bg-[#0a192f] border border-slate-800 border-t-4 ${col.color} overflow-hidden shadow-lg`}
              >
                <div className="px-4 py-3 border-b border-slate-800 bg-slate-900/50 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="text-xs font-extrabold text-white">
                      {col.label}
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-800 text-slate-300">
                      {colLeads.length}
                    </span>
                  </div>
                  {colValue > 0 && (
                    <span className="text-xs font-mono font-bold text-amber-300">
                      Est. ৳ {Math.round(colValue).toLocaleString("en-US")}
                    </span>
                  )}
                </div>

                {colLeads.length === 0 ? (
                  <div className="py-3 px-4 text-xs text-slate-500 italic">
                    No leads in this stage
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 p-3.5">
                    {colLeads.map((l) => (
                      <div
                        key={l.id}
                        onClick={() => setActiveLead(l)}
                        className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 hover:border-[#02A5F2]/50 transition cursor-pointer space-y-2 flex flex-col justify-between"
                      >
                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-[10px] font-bold text-[#58C4FF]">
                              {l.lead_code}
                            </span>
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300">
                              {l.source.replace("_", " ")}
                            </span>
                          </div>
                          <div>
                            <div className="text-xs font-bold text-white">
                              {l.name}
                            </div>
                            {l.organization && (
                              <div className="text-[11px] text-slate-400 truncate">
                                {l.organization}
                              </div>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-300 flex items-center gap-1.5">
                            <Phone className="w-3 h-3 text-emerald-400 shrink-0" />
                            <span className="truncate">{l.mobile}</span>
                          </div>
                          {l.estimated_budget > 0 && (
                            <div className="text-xs font-mono font-extrabold text-amber-300">
                              Est. ৳{" "}
                              {Math.round(l.estimated_budget).toLocaleString("en-US")}
                            </div>
                          )}
                        </div>
                        <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between gap-2">
                          <Link
                            href={`/admin/quotations/new?leadId=${l.id}`}
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-1 text-[10px] font-bold text-[#58C4FF] hover:underline"
                          >
                            <FileSpreadsheet className="w-3 h-3" />
                            + Quotation
                          </Link>
                          <span className="text-[10px] text-slate-500">
                            Details →
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        /* TABLE VIEW */
        <div className="rounded-2xl bg-[#0a192f] border border-slate-800 overflow-hidden shadow-xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-950/60 border-b border-slate-800 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  <th className="py-3 px-4">Lead #</th>
                  <th className="py-3 px-4">Client</th>
                  <th className="py-3 px-4">Source</th>
                  <th className="py-3 px-4">Stage</th>
                  <th className="py-3 px-4 text-right">Est. Budget</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {filteredLeads.map((l) => (
                  <tr
                    key={l.id}
                    onClick={() => setActiveLead(l)}
                    className="hover:bg-slate-900/40 cursor-pointer"
                  >
                    <td className="py-3 px-4 font-mono font-bold text-[#58C4FF]">
                      {l.lead_code}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-bold text-white">{l.name}</div>
                      <div className="text-slate-400">
                        {l.mobile}
                        {l.organization ? ` · ${l.organization}` : ""}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-slate-300">
                      {l.source.replace("_", " ")}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                          stageMeta(l.stage).pill
                        }`}
                      >
                        {stageMeta(l.stage).label}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-bold text-white">
                      {l.estimated_budget > 0
                        ? `৳ ${l.estimated_budget.toLocaleString("en-US")}`
                        : "—"}
                    </td>
                    <td
                      className="py-3 px-4 text-right"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <Link
                        href={`/admin/quotations/new?leadId=${l.id}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0067E0]/20 text-[#58C4FF] font-bold border border-[#02A5F2]/30"
                      >
                        Create Quotation
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SLIDE-OVER LEAD DETAIL DRAWER */}
      {activeLead && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex justify-end"
          onClick={() => setActiveLead(null)}
        >
          <div
            className="w-full max-w-xl bg-[#0a192f] border-l border-slate-800 h-full overflow-y-auto p-6 space-y-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 pb-4 border-b border-slate-800">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-extrabold text-[#58C4FF]">
                    {activeLead.lead_code}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                      stageMeta(activeLead.stage).pill
                    }`}
                  >
                    {stageMeta(activeLead.stage).label}
                  </span>
                </div>
                <h2 className="text-xl font-extrabold text-white mt-1">
                  {activeLead.name}
                </h2>
                {activeLead.organization && (
                  <p className="text-xs text-slate-400 flex items-center gap-1.5 mt-0.5">
                    <Building2 className="w-3.5 h-3.5 text-[#02A5F2]" />
                    {activeLead.organization}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setActiveLead(null)}
                className="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Quick CTA Bar */}
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href={`/admin/quotations/new?leadId=${activeLead.id}`}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#0067E0] hover:bg-[#0284C7] text-white text-xs font-extrabold"
              >
                <FileSpreadsheet className="w-4 h-4" />
                Create Quotation for Lead
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <button
                type="button"
                onClick={() => handleDeleteLead(activeLead.id)}
                className="p-2.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20 cursor-pointer"
                title="Delete Lead"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>

            {/* Stage Selector & Budget / Follow-up */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div>
                <label className="block text-slate-400 font-semibold mb-1">
                  Pipeline Stage
                </label>
                <select
                  value={activeLead.stage}
                  onChange={(e) =>
                    handleUpdateLead(
                      activeLead.id,
                      { stage: e.target.value as LeadStage },
                      "Stage updated!"
                    )
                  }
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-semibold"
                >
                  {STAGES.map((s) => (
                    <option key={s.key} value={s.key}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-slate-400 font-semibold mb-1">
                  Est. Budget (৳)
                </label>
                <input
                  type="number"
                  value={activeLead.estimated_budget}
                  onChange={(e) =>
                    setActiveLead({
                      ...activeLead,
                      estimated_budget: Number(e.target.value) || 0,
                    })
                  }
                  onBlur={() =>
                    handleUpdateLead(activeLead.id, {
                      estimated_budget: activeLead.estimated_budget,
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono"
                />
              </div>
              <div>
                <label className="block text-slate-400 font-semibold mb-1">
                  Next Follow-up
                </label>
                <input
                  type="date"
                  value={activeLead.next_followup_at}
                  onChange={(e) =>
                    handleUpdateLead(
                      activeLead.id,
                      { next_followup_at: e.target.value },
                      "Follow-up date saved!"
                    )
                  }
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
                />
              </div>
            </div>

            {/* Contact & Project Info */}
            <div className="rounded-xl bg-slate-900/60 border border-slate-800 p-4 space-y-2 text-xs">
              <div>
                <span className="text-slate-400">Mobile: </span>
                <span className="text-white font-bold">{activeLead.mobile}</span>
              </div>
              {activeLead.address && (
                <div>
                  <span className="text-slate-400">Address / Area: </span>
                  <span className="text-slate-200">{activeLead.address}</span>
                </div>
              )}
              {activeLead.property_type && (
                <div>
                  <span className="text-slate-400">Property: </span>
                  <span className="text-slate-200">
                    {activeLead.property_type}
                    {activeLead.property_stage
                      ? ` (${activeLead.property_stage})`
                      : ""}
                  </span>
                </div>
              )}
              {activeLead.interested_systems?.length > 0 && (
                <div className="pt-1 flex flex-wrap gap-1.5">
                  {activeLead.interested_systems.map((sys) => (
                    <span
                      key={sys}
                      className="px-2 py-0.5 rounded-md bg-[#0067E0]/15 border border-[#02A5F2]/30 text-[#58C4FF] text-[11px] font-semibold"
                    >
                      {sys}
                    </span>
                  ))}
                </div>
              )}
              {activeLead.notes && (
                <div className="pt-2 border-t border-slate-800 text-slate-300">
                  {activeLead.notes}
                </div>
              )}
            </div>

            {/* Activity Log */}
            <div className="space-y-3">
              <div className="text-xs font-extrabold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                <MessageSquarePlus className="w-4 h-4 text-[#02A5F2]" />
                Follow-up &amp; Activity Log
              </div>
              <form onSubmit={handleAddActivity} className="space-y-2 text-xs">
                <div className="flex gap-2">
                  <select
                    value={activityType}
                    onChange={(e) => setActivityType(e.target.value as any)}
                    className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
                  >
                    <option value="call">Phone Call</option>
                    <option value="whatsapp">WhatsApp</option>
                    <option value="site_visit">Site Survey</option>
                    <option value="note">Internal Note</option>
                  </select>
                  <input
                    type="text"
                    value={activityNote}
                    onChange={(e) => setActivityNote(e.target.value)}
                    placeholder="Log call summary or next step..."
                    className="flex-1 px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
                  />
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-4 py-2 rounded-xl bg-[#0067E0] text-white font-bold cursor-pointer"
                  >
                    Log
                  </button>
                </div>
              </form>

              <div className="space-y-2">
                {(activeLead.activity_log || []).map((a) => (
                  <div
                    key={a.id}
                    className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs"
                  >
                    <div className="flex items-center justify-between text-[10px] text-slate-500 mb-1">
                      <span className="uppercase font-bold text-[#58C4FF]">
                        {a.type.replace("_", " ")}
                      </span>
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        {new Date(a.at).toLocaleString()}
                      </span>
                    </div>
                    <div className="text-slate-200">{a.message}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CREATE LEAD MODAL */}
      {createOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setCreateOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-2xl bg-[#0a192f] border border-slate-700 shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-white">
                Add New Sales Lead
              </h3>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateLead} className="p-5 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 font-semibold mb-1">
                    Contact Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={newForm.name}
                    onChange={(e) =>
                      setNewForm({ ...newForm, name: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 font-semibold mb-1">
                    Mobile / WhatsApp *
                  </label>
                  <input
                    type="text"
                    required
                    value={newForm.mobile}
                    onChange={(e) =>
                      setNewForm({ ...newForm, mobile: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 font-semibold mb-1">
                    Organization / Project
                  </label>
                  <input
                    type="text"
                    value={newForm.organization}
                    onChange={(e) =>
                      setNewForm({ ...newForm, organization: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 font-semibold mb-1">
                    Lead Source
                  </label>
                  <select
                    value={newForm.source}
                    onChange={(e) =>
                      setNewForm({ ...newForm, source: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
                  >
                    {SOURCES.map((s) => (
                      <option key={s.value} value={s.value}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-slate-400 font-semibold mb-1">
                    Estimated Budget (৳)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={newForm.estimated_budget}
                    onChange={(e) =>
                      setNewForm({
                        ...newForm,
                        estimated_budget: Number(e.target.value) || 0,
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 font-semibold mb-1">
                    Next Follow-up
                  </label>
                  <input
                    type="date"
                    value={newForm.next_followup_at}
                    onChange={(e) =>
                      setNewForm({
                        ...newForm,
                        next_followup_at: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
                  />
                </div>
              </div>
              <div>
                <label className="block text-slate-400 font-semibold mb-1">
                  Address / Area
                </label>
                <input
                  type="text"
                  value={newForm.address}
                  onChange={(e) =>
                    setNewForm({ ...newForm, address: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-400 font-semibold mb-1">
                  Requirements / Notes
                </label>
                <textarea
                  rows={2}
                  value={newForm.notes}
                  onChange={(e) =>
                    setNewForm({ ...newForm, notes: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
                />
              </div>
              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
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
                  Create Lead
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
