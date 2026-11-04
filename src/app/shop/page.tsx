import React, { Suspense } from "react";
import AuraShopArchive from "@/components/shop/AuraShopArchive";
import {
  getMainShopSubcatCards,
  getShopSidebarCategoryTree,
} from "@/lib/catalog";
import { getAllShopProducts, getDbBrands } from "@/lib/db";

interface ShopPageProps {
  searchParams: Promise<{ s?: string; q?: string; search?: string; filter_brand?: string; brand?: string }>;
}

function ShopArchiveSkeleton() {
  return (
    <div className="container mx-auto px-4 pt-36 pb-8 animate-pulse space-y-8">
      <div className="space-y-3">
        <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-48" />
        <div className="h-9 bg-slate-200 dark:bg-slate-800 rounded w-72" />
      </div>

      <div className="flex gap-3 overflow-x-auto pb-2">
        {[...Array(6)].map((_, i) => (
          <div key={i} className="h-10 w-36 bg-slate-200 dark:bg-slate-800 rounded-full shrink-0" />
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        <div className="hidden lg:block space-y-6">
          <div className="h-64 bg-slate-100 dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4" />
          <div className="h-48 bg-slate-100 dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4" />
        </div>

        <div className="lg:col-span-3 grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="space-y-3 border border-slate-200 dark:border-slate-800 rounded-2xl p-3 bg-white dark:bg-slate-900">
              <div className="aspect-square bg-slate-200 dark:bg-slate-800 rounded-xl" />
              <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-3/4" />
              <div className="h-3 bg-slate-200 dark:bg-slate-800 rounded w-1/2" />
              <div className="h-5 bg-slate-200 dark:bg-slate-800 rounded w-1/3" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

async function ShopContent({ searchParams }: ShopPageProps) {
  const sp = await searchParams;
  // Fetch real product data and brands directly from dedicated PostgreSQL database
  const [products, dbBrands] = await Promise.all([
    getAllShopProducts(),
    getDbBrands(),
  ]);

  const brands = dbBrands.map((b) => ({
    id: b.id,
    name: b.name,
    slug: b.slug,
    count: b.product_count || 0,
  }));
  const mainCards = getMainShopSubcatCards();
  const sidebarTree = getShopSidebarCategoryTree();

  return (
    <AuraShopArchive
      title="Shop"
      breadcrumbs={[{ label: "Shop" }]}
      products={products}
      subcatCards={mainCards}
      subcatsTitle="Main Categories"
      sidebarCategoryTree={sidebarTree}
      brands={brands}
      activeBrandSlug={sp.filter_brand || sp.brand || ""}
      initialSearch={sp.s || sp.q || sp.search || ""}
    />
  );
}

export default function ShopPage({ searchParams }: ShopPageProps) {
  return (
    <Suspense fallback={<ShopArchiveSkeleton />}>
      <ShopContent searchParams={searchParams} />
    </Suspense>
  );
}
