import React, { Suspense } from "react";
import { notFound } from "next/navigation";
import {
  getQuotationById,
  listCustomers,
  listServices,
  listPolicyTemplates,
} from "@/lib/erp";
import { quotationToEditableDoc } from "@/lib/erp-mappers";
import ErpDocumentEditor from "@/components/admin/ErpDocumentEditor";

async function QuotationDetailLoader({
  paramsPromise,
}: {
  paramsPromise: Promise<{ id: string }>;
}) {
  const { id } = await paramsPromise;
  const numId = Number(id);
  if (!Number.isFinite(numId)) notFound();

  const [quotation, customers, services, policies] = await Promise.all([
    getQuotationById(numId),
    listCustomers(),
    listServices(true),
    listPolicyTemplates(),
  ]);

  if (!quotation) notFound();

  return (
    <ErpDocumentEditor
      mode="quotation"
      initialDoc={quotationToEditableDoc(quotation)}
      isNewInitial={false}
      customers={customers}
      services={services}
      policies={policies}
    />
  );
}

export default function QuotationDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={<div className="p-8 text-sm text-slate-400">Loading quotation...</div>}
    >
      <QuotationDetailLoader paramsPromise={params} />
    </Suspense>
  );
}
