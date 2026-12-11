import React, { Suspense } from "react";
import { listPolicyTemplates } from "@/lib/erp";
import PoliciesClient from "./PoliciesClient";

async function PoliciesLoader() {
  const policies = await listPolicyTemplates();
  return <PoliciesClient initialPolicies={policies} />;
}

export default function AdminPoliciesPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-sm text-slate-400">
          Loading Default Policy Templates...
        </div>
      }
    >
      <PoliciesLoader />
    </Suspense>
  );
}
