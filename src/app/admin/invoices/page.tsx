import React, { Suspense } from "react";
import { listInvoices } from "@/lib/invoices";
import InvoicesClient from "./InvoicesClient";

async function InvoicesLoader() {
  const invoices = await listInvoices();
  return <InvoicesClient initialInvoices={invoices} />;
}

export default function AdminInvoicesPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-slate-400 text-sm">
          Loading Invoice &amp; Warranty Studio...
        </div>
      }
    >
      <InvoicesLoader />
    </Suspense>
  );
}
