"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft, Printer, Pencil } from "lucide-react";

export default function PrintToolbar({
  title,
  backHref,
  editHref,
}: {
  title: string;
  backHref: string;
  editHref: string;
}) {
  return (
    <div className="print:hidden sticky top-0 z-30 bg-[#0b172b]/95 backdrop-blur border-b border-slate-800 px-4 sm:px-6 py-3">
      <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            href={backHref}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Register
          </Link>
          <span className="text-sm font-semibold text-white">{title}</span>
          <span className="hidden sm:inline-block text-xs text-slate-400">
            Use Chrome / Edge &ldquo;Save as PDF&rdquo; with Background Graphics enabled
          </span>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href={editHref}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
          >
            <Pencil className="w-3.5 h-3.5" />
            Edit Document
          </Link>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 px-4 py-1.5 text-xs font-semibold text-white shadow-sm cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            Print / Save PDF
          </button>
        </div>
      </div>
    </div>
  );
}
