import React, { Suspense } from "react";
import { notFound } from "next/navigation";
import { getInvoiceById } from "@/lib/invoices";
import { listCustomers, listServices, listPolicyTemplates } from "@/lib/erp";
import { invoiceToEditableDoc } from "@/lib/erp-mappers";
import ErpDocumentEditor from "@/components/admin/ErpDocumentEditor";

async function InvoiceDetailLoader({
  paramsPromise,
}: {
  paramsPromise: Promise<{ id: string }>;
}) {
  const { id } = await paramsPromise;
  const numId = Number(id);
  if (!Number.isFinite(numId)) notFound();

  const [invoice, customers, services, policies] = await Promise.all([
    getInvoiceById(numId),
    listCustomers(),
    listServices(true),
    listPolicyTemplates(),
  ]);

  if (!invoice) notFound();

  return (
    <ErpDocumentEditor
      mode="invoice"
      initialDoc={invoiceToEditableDoc(invoice)}
      isNewInitial={false}
      customers={customers}
      services={services}
      policies={policies}
    />
  );
}

export default function InvoiceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={<div className="p-8 text-sm text-slate-400">Loading invoice...</div>}
    >
      <InvoiceDetailLoader paramsPromise={params} />
    </Suspense>
  );
}
