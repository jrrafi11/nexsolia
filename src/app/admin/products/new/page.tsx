import React from "react";
import { getDbCategories, getDbBrands } from "@/lib/db";
import ProductForm from "@/components/admin/ProductForm";

export default async function NewProductPage() {
  const [categories, brands] = await Promise.all([
    getDbCategories(),
    getDbBrands(),
  ]);

  return (
    <ProductForm
      categories={categories}
      brands={brands}
      isEdit={false}
    />
  );
}
