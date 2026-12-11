import React, { Suspense } from "react";
import { listInvoices } from "@/lib/invoices";
import InvoicesListClient from "./InvoicesListClient";

async function InvoicesLoader() {
  const invoices = await listInvoices();
  return <InvoicesListClient initialInvoices={invoices} />;
}

export default function AdminInvoicesPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-sm text-slate-400">Loading invoices register...</div>
      }
    >
      <InvoicesLoader />
    </Suspense>
  );
}
