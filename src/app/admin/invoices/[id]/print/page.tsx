import React, { Suspense } from "react";
import { notFound } from "next/navigation";
import { getInvoiceById } from "@/lib/invoices";
import { invoiceToPrintableDoc } from "@/lib/erp-mappers";
import ErpDocumentPrint from "@/components/admin/ErpDocumentPrint";
import PrintToolbar from "@/components/admin/PrintToolbar";

async function InvoicePrintLoader({
  paramsPromise,
}: {
  paramsPromise: Promise<{ id: string }>;
}) {
  const { id } = await paramsPromise;
  const numId = Number(id);
  if (!Number.isFinite(numId)) notFound();

  const invoice = await getInvoiceById(numId);
  if (!invoice) notFound();

  const doc = invoiceToPrintableDoc(invoice);

  return (
    <div className="min-h-screen bg-slate-900 print:bg-white">
      <PrintToolbar
        title={`Invoice ${invoice.invoice_no}`}
        backHref="/admin/invoices"
        editHref={`/admin/invoices/${invoice.id}`}
      />
      <div className="py-6 px-4 print:p-0">
        <ErpDocumentPrint doc={doc} />
      </div>
    </div>
  );
}

export default function InvoicePrintPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={<div className="p-8 text-sm text-slate-300">Rendering invoice PDF view...</div>}
    >
      <InvoicePrintLoader paramsPromise={params} />
    </Suspense>
  );
}
