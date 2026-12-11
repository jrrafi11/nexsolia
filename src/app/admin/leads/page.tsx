import React, { Suspense } from "react";
import { listLeads } from "@/lib/erp";
import LeadsClient from "./LeadsClient";

async function LeadsLoader() {
  const leads = await listLeads();
  return <LeadsClient initialLeads={leads} />;
}

export default function AdminLeadsPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-sm text-slate-400">
          Loading CRM Leads &amp; Pipeline...
        </div>
      }
    >
      <LeadsLoader />
    </Suspense>
  );
}
