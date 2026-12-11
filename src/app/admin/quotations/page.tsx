import React, { Suspense } from "react";
import { listQuotations } from "@/lib/erp";
import QuotationsListClient from "./QuotationsListClient";

async function QuotationsLoader() {
  const quotations = await listQuotations();
  return <QuotationsListClient initialQuotations={quotations} />;
}

export default function AdminQuotationsPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-sm text-slate-400">Loading quotations register...</div>
      }
    >
      <QuotationsLoader />
    </Suspense>
  );
}
