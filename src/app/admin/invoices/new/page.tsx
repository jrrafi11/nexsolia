import React, { Suspense } from "react";
import {
  listCustomers,
  listServices,
  listPolicyTemplates,
  getCustomerById,
} from "@/lib/erp";
import { getNextInvoiceNumber } from "@/lib/invoices";
import { buildNewEditableDoc, pickDefaultPolicy } from "@/lib/erp-mappers";
import ErpDocumentEditor from "@/components/admin/ErpDocumentEditor";

async function NewInvoiceLoader({
  searchParamsPromise,
}: {
  searchParamsPromise: Promise<{ customerId?: string }>;
}) {
  const sp = await searchParamsPromise;
  const customerId = sp.customerId ? Number(sp.customerId) : null;

  const [docNo, customers, services, policies, customer] = await Promise.all([
    getNextInvoiceNumber(),
    listCustomers(),
    listServices(true),
    listPolicyTemplates(),
    customerId && Number.isFinite(customerId) ? getCustomerById(customerId) : Promise.resolve(null),
  ]);

  const defaultPolicy = pickDefaultPolicy(policies, "invoice");
  const initialDoc = buildNewEditableDoc({
    mode: "invoice",
    docNo,
    defaultPolicy,
    customer,
  });

  return (
    <ErpDocumentEditor
      mode="invoice"
      initialDoc={initialDoc}
      isNewInitial={true}
      customers={customers}
      services={services}
      policies={policies}
    />
  );
}

export default function NewInvoicePage({
  searchParams,
}: {
  searchParams: Promise<{ customerId?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-sm text-slate-400">Preparing invoice editor...</div>
      }
    >
      <NewInvoiceLoader searchParamsPromise={searchParams} />
    </Suspense>
  );
}
