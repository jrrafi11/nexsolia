import React, { Suspense } from "react";
import AdminShell from "@/components/admin/AdminShell";

export const metadata = {
  title: "Nexsolia Admin | Products & Orders Management",
  description: "Nexsolia Smart Solutions E-Commerce & IoT Administration Portal",
};

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={null}>
      <AdminShell>{children}</AdminShell>
    </Suspense>
  );
}
