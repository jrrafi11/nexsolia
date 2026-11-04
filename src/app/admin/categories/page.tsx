import React, { Suspense } from "react";
import CategoriesClient from "./CategoriesClient";
import { Loader2 } from "lucide-react";

export const metadata = {
  title: "Category Management | Nexsolia Admin",
  description: "Manage catalog primary and secondary category hierarchies in PostgreSQL.",
};

export default function AdminCategoriesPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-[500px]">
          <Loader2 className="w-8 h-8 animate-spin text-[#02A5F2]" />
        </div>
      }
    >
      <CategoriesClient />
    </Suspense>
  );
}

