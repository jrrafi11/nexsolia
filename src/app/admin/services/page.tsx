import React, { Suspense } from "react";
import { listServices } from "@/lib/erp";
import ServicesClient from "./ServicesClient";

async function ServicesLoader() {
  const services = await listServices();
  return <ServicesClient initialServices={services} />;
}

export default function AdminServicesPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-sm text-slate-400">
          Loading Services &amp; Installation Catalog...
        </div>
      }
    >
      <ServicesLoader />
    </Suspense>
  );
}
