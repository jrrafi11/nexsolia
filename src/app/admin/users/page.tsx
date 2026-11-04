import React, { Suspense } from "react";
import UsersClient from "./UsersClient";
import { Loader2 } from "lucide-react";

export const metadata = {
  title: "Team & Role-Based Access Control | Nexsolia Admin",
  description: "Manage administrative users, credentials, and role-based permissions.",
};

export default function AdminUsersPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-[500px]">
          <Loader2 className="w-8 h-8 animate-spin text-[#02A5F2]" />
        </div>
      }
    >
      <UsersClient />
    </Suspense>
  );
}

