import React, { Suspense } from "react";
import { listCustomers } from "@/lib/erp";
import CustomersClient from "./CustomersClient";

async function CustomersLoader() {
  const customers = await listCustomers();
  return <CustomersClient initialCustomers={customers} />;
}

export default function AdminCustomersPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-sm text-slate-400">
          Loading Client Directory...
        </div>
      }
    >
      <CustomersLoader />
    </Suspense>
  );
}
