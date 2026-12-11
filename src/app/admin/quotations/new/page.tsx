import React, { Suspense } from "react";
import {
  listCustomers,
  listServices,
  listPolicyTemplates,
  getNextQuotationNumber,
  getCustomerById,
  getLeadById,
} from "@/lib/erp";
import { buildNewEditableDoc, pickDefaultPolicy } from "@/lib/erp-mappers";
import ErpDocumentEditor from "@/components/admin/ErpDocumentEditor";

async function NewQuotationLoader({
  searchParamsPromise,
}: {
  searchParamsPromise: Promise<{ leadId?: string; customerId?: string }>;
}) {
  const sp = await searchParamsPromise;
  const leadId = sp.leadId ? Number(sp.leadId) : null;
  const customerId = sp.customerId ? Number(sp.customerId) : null;

  const [docNo, customers, services, policies, lead, customer] = await Promise.all([
    getNextQuotationNumber(),
    listCustomers(),
    listServices(true),
    listPolicyTemplates(),
    leadId && Number.isFinite(leadId) ? getLeadById(leadId) : Promise.resolve(null),
    customerId && Number.isFinite(customerId) ? getCustomerById(customerId) : Promise.resolve(null),
  ]);

  const resolvedCustomer =
    customer ||
    (lead?.customer_id ? customers.find((c) => c.id === lead.customer_id) || null : null);
  const defaultPolicy = pickDefaultPolicy(policies, "quotation");
  const initialDoc = buildNewEditableDoc({
    mode: "quotation",
    docNo,
    defaultPolicy,
    customer: resolvedCustomer,
    lead,
  });

  return (
    <ErpDocumentEditor
      mode="quotation"
      initialDoc={initialDoc}
      isNewInitial={true}
      customers={customers}
      services={services}
      policies={policies}
    />
  );
}

export default function NewQuotationPage({
  searchParams,
}: {
  searchParams: Promise<{ leadId?: string; customerId?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-sm text-slate-400">Preparing quotation editor...</div>
      }
    >
      <NewQuotationLoader searchParamsPromise={searchParams} />
    </Suspense>
  );
}
