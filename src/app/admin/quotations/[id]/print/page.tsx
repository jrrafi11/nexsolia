import React, { Suspense } from "react";
import { notFound } from "next/navigation";
import { getQuotationById } from "@/lib/erp";
import { quotationToPrintableDoc } from "@/lib/erp-mappers";
import ErpDocumentPrint from "@/components/admin/ErpDocumentPrint";
import PrintToolbar from "@/components/admin/PrintToolbar";

async function QuotationPrintLoader({
  paramsPromise,
}: {
  paramsPromise: Promise<{ id: string }>;
}) {
  const { id } = await paramsPromise;
  const numId = Number(id);
  if (!Number.isFinite(numId)) notFound();

  const quotation = await getQuotationById(numId);
  if (!quotation) notFound();

  const doc = quotationToPrintableDoc(quotation);

  return (
    <div className="min-h-screen bg-slate-900 print:bg-white">
      <PrintToolbar
        title={`Quotation ${quotation.quote_no}`}
        backHref="/admin/quotations"
        editHref={`/admin/quotations/${quotation.id}`}
      />
      <div className="py-6 px-4 print:p-0">
        <ErpDocumentPrint doc={doc} />
      </div>
    </div>
  );
}

export default function QuotationPrintPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={<div className="p-8 text-sm text-slate-300">Rendering quotation PDF view...</div>}
    >
      <QuotationPrintLoader paramsPromise={params} />
    </Suspense>
  );
}
