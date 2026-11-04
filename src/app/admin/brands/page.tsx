import React, { Suspense } from "react";
import BrandsClient from "./BrandsClient";
import { Loader2 } from "lucide-react";

export const metadata = {
  title: "Brand Management | Nexsolia Admin",
  description: "Manage global ecosystems and technology partner brands in PostgreSQL.",
};

export default function AdminBrandsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-[500px]">
          <Loader2 className="w-8 h-8 animate-spin text-[#02A5F2]" />
        </div>
      }
    >
      <BrandsClient />
    </Suspense>
  );
}

