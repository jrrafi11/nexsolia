"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useSearchParams } from "next/navigation";
import {
  LayoutDashboard,
  Package,
  PlusCircle,
  ShoppingCart,
  Store,
  Database,
  ExternalLink,
  Layers,
  LogOut,
  ShieldCheck,
  ShieldAlert,
  Loader2,
  Users,
  Shield,
  User,
  FolderTree,
  Award,
  FileText,
  Target,
  FileCheck2,
  Wrench,
  BookUser,
} from "lucide-react";
import { ROLE_LABELS } from "@/lib/auth";
import { UserRole } from "@/lib/users";

export default function AdminShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [loggingOut, setLoggingOut] = useState(false);
  const [currentUser, setCurrentUser] = useState<{
    userId: number;
    name: string;
    email: string;
    role: UserRole;
  } | null>(null);
  const [unauthWarning, setUnauthWarning] = useState<string | null>(null);

  // If on login page or chromeless print view, render without admin sidebar/topbar
  if (pathname === "/admin/login") {
    return (
      <div className="min-h-screen bg-[#071324] text-slate-100 flex flex-col">
        {children}
      </div>
    );
  }
  if (pathname?.endsWith("/print")) {
    return <>{children}</>;
  }

  // Check unauthorized query param
  useEffect(() => {
    const unauth = searchParams.get("unauthorized");
    if (unauth) {
      if (unauth === "users") {
        setUnauthWarning("Access Restricted: Only Super Admins can manage team members.");
      } else if (unauth === "orders") {
        setUnauthWarning("Access Restricted: Your role does not have permission to view CRM, sales, or orders.");
      } else if (unauth === "erp_settings") {
        setUnauthWarning("Access Restricted: Only Admins and Super Admins can edit ERP policy templates.");
      } else if (unauth === "products") {
        setUnauthWarning("Access Restricted: Your role does not have permission to view products or services.");
      } else if (unauth === "products_edit") {
        setUnauthWarning("Access Restricted: Your role is read-only or not authorized to create/edit records.");
      } else {
        setUnauthWarning("Access Restricted: Insufficient privileges for requested resource.");
      }
      setTimeout(() => setUnauthWarning(null), 6000);
    }
  }, [searchParams]);

  // Load current session user info
  useEffect(() => {
    fetch("/api/admin/auth/me")
      .then((res) => res.json())
      .then((data) => {
        if (data.authenticated && data.user) {
          setCurrentUser(data.user);
        }
      })
      .catch(() => {});
  }, []);

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await fetch("/api/admin/auth/logout", { method: "POST" });
    } catch {
      // Ignore network errors on logout
    } finally {
      window.location.href = "/admin/login";
    }
  };

  const isActive = (path: string) => {
    if (path === "/admin") return pathname === "/admin";
    return pathname.startsWith(path);
  };

  const userRole = currentUser?.role || "super_admin";
  const roleMeta = ROLE_LABELS[userRole] || ROLE_LABELS.admin;

  const canSeeProducts = userRole !== "order_manager";
  const canEditProducts =
    userRole === "super_admin" ||
    userRole === "admin" ||
    userRole === "product_manager";
  const canSeeOrders = userRole !== "product_manager";
  const canEditSales =
    userRole === "super_admin" ||
    userRole === "admin" ||
    userRole === "order_manager";
  const canSeePolicies = userRole === "super_admin" || userRole === "admin";
  const isSuperAdmin = userRole === "super_admin";

  return (
    <div className="min-h-screen bg-[#071324] text-slate-100 flex flex-col md:flex-row antialiased font-sans">
      {/* Sidebar */}
      <aside className="w-full md:w-64 bg-[#0a192f] border-r border-slate-800/80 flex flex-col shrink-0">
        {/* Brand Header */}
        <div className="p-4 border-b border-slate-800/80 flex flex-col gap-2">
          <Link href="/admin" className="flex items-center group">
            <Image
              src="/nexsolia-logo-dark.png"
              alt="Nexsolia"
              width={180}
              height={52}
              className="h-8 w-auto object-contain transition-opacity group-hover:opacity-90"
              priority
            />
          </Link>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-[#0067E0]/15 border border-[#0067E0]/30 text-[10px] tracking-wider uppercase font-bold text-[#02A5F2]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#02A5F2] animate-pulse" />
              Admin Console
            </span>
          </div>
        </div>

        {/* Navigation */}
        <nav className="p-4 space-y-1 flex-1 overflow-y-auto">
          <div className="px-3 py-1.5 text-[10px] font-bold tracking-wider uppercase text-slate-400">
            Overview
          </div>
          <Link
            href="/admin"
            className={`flex items-center gap-3 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all group ${
              isActive("/admin")
                ? "bg-[#0067E0]/20 text-[#02A5F2] border border-[#02A5F2]/30 shadow-sm"
                : "text-slate-300 hover:text-white hover:bg-slate-800/60"
            }`}
          >
            <LayoutDashboard className="w-4 h-4 text-[#02A5F2] group-hover:scale-110 transition-transform" />
            <span>Dashboard</span>
          </Link>

          {/* CRM & Sales (Hidden for product_manager) */}
          {canSeeOrders && (
            <>
              <div className="pt-3 px-3 py-1.5 text-[10px] font-bold tracking-wider uppercase text-slate-400">
                CRM &amp; Sales
              </div>
              <Link
                href="/admin/leads"
                className={`flex items-center gap-3 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all group ${
                  isActive("/admin/leads")
                    ? "bg-[#0067E0]/20 text-emerald-400 border border-emerald-500/30 shadow-sm"
                    : "text-slate-300 hover:text-white hover:bg-slate-800/60"
                }`}
              >
                <Target className="w-4 h-4 text-emerald-400 group-hover:scale-110 transition-transform" />
                <span>Leads &amp; Pipeline</span>
              </Link>
              <Link
                href="/admin/customers"
                className={`flex items-center gap-3 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all group ${
                  isActive("/admin/customers")
                    ? "bg-[#0067E0]/20 text-[#02A5F2] border border-[#02A5F2]/30 shadow-sm"
                    : "text-slate-300 hover:text-white hover:bg-slate-800/60"
                }`}
              >
                <BookUser className="w-4 h-4 text-sky-400 group-hover:scale-110 transition-transform" />
                <span>Client Directory</span>
              </Link>
              <Link
                href="/admin/quotations"
                className={`flex items-center gap-3 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all group ${
                  isActive("/admin/quotations")
                    ? "bg-[#0067E0]/20 text-[#02A5F2] border border-[#02A5F2]/30 shadow-sm"
                    : "text-slate-300 hover:text-white hover:bg-slate-800/60"
                }`}
              >
                <FileCheck2 className="w-4 h-4 text-cyan-400 group-hover:scale-110 transition-transform" />
                <span>Quotations</span>
              </Link>
              <Link
                href="/admin/invoices"
                className={`flex items-center gap-3 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all group ${
                  isActive("/admin/invoices")
                    ? "bg-[#0067E0]/20 text-[#02A5F2] border border-[#02A5F2]/30 shadow-sm"
                    : "text-slate-300 hover:text-white hover:bg-slate-800/60"
                }`}
              >
                <FileText className="w-4 h-4 text-[#02A5F2] group-hover:scale-110 transition-transform" />
                <span>Invoices &amp; Payments</span>
              </Link>
              <Link
                href="/admin/orders"
                className={`flex items-center gap-3 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all group ${
                  isActive("/admin/orders")
                    ? "bg-[#0067E0]/20 text-amber-400 border border-amber-500/30 shadow-sm"
                    : "text-slate-300 hover:text-white hover:bg-slate-800/60"
                }`}
              >
                <ShoppingCart className="w-4 h-4 text-amber-400 group-hover:scale-110 transition-transform" />
                <span>Store Orders</span>
              </Link>
            </>
          )}

          {/* Catalog & Services (Hidden for order_manager) */}
          {canSeeProducts && (
            <>
              <div className="pt-3 px-3 py-1.5 text-[10px] font-bold tracking-wider uppercase text-slate-400">
                Catalog &amp; Services
              </div>
              <Link
                href="/admin/products"
                className={`flex items-center gap-3 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all group ${
                  isActive("/admin/products") &&
                  pathname !== "/admin/products/new"
                    ? "bg-[#0067E0]/20 text-[#02A5F2] border border-[#02A5F2]/30 shadow-sm"
                    : "text-slate-300 hover:text-white hover:bg-slate-800/60"
                }`}
              >
                <Package className="w-4 h-4 text-[#0067E0] group-hover:scale-110 transition-transform" />
                <span>All Products</span>
              </Link>
              {canEditProducts && (
                <Link
                  href="/admin/products/new"
                  className={`flex items-center gap-3 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all group ${
                    isActive("/admin/products/new")
                      ? "bg-[#0067E0]/20 text-emerald-400 border border-emerald-500/30 shadow-sm"
                      : "text-slate-300 hover:text-white hover:bg-slate-800/60"
                  }`}
                >
                  <PlusCircle className="w-4 h-4 text-emerald-400 group-hover:scale-110 transition-transform" />
                  <span>Add Product</span>
                </Link>
              )}
              <Link
                href="/admin/services"
                className={`flex items-center gap-3 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all group ${
                  isActive("/admin/services")
                    ? "bg-[#0067E0]/20 text-[#02A5F2] border border-[#02A5F2]/30 shadow-sm"
                    : "text-slate-300 hover:text-white hover:bg-slate-800/60"
                }`}
              >
                <Wrench className="w-4 h-4 text-teal-400 group-hover:scale-110 transition-transform" />
                <span>Services &amp; Installation</span>
              </Link>
              <Link
                href="/admin/categories"
                className={`flex items-center gap-3 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all group ${
                  isActive("/admin/categories")
                    ? "bg-[#0067E0]/20 text-[#02A5F2] border border-[#02A5F2]/30 shadow-sm"
                    : "text-slate-300 hover:text-white hover:bg-slate-800/60"
                }`}
              >
                <FolderTree className="w-4 h-4 text-cyan-400 group-hover:scale-110 transition-transform" />
                <span>Categories</span>
              </Link>
              <Link
                href="/admin/brands"
                className={`flex items-center gap-3 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all group ${
                  isActive("/admin/brands")
                    ? "bg-[#0067E0]/20 text-[#02A5F2] border border-[#02A5F2]/30 shadow-sm"
                    : "text-slate-300 hover:text-white hover:bg-slate-800/60"
                }`}
              >
                <Award className="w-4 h-4 text-amber-400 group-hover:scale-110 transition-transform" />
                <span>Brands</span>
              </Link>
            </>
          )}

          {/* ERP Settings (Admin & Super Admin) */}
          {canSeePolicies && (
            <>
              <div className="pt-3 px-3 py-1.5 text-[10px] font-bold tracking-wider uppercase text-slate-400">
                ERP Settings
              </div>
              <Link
                href="/admin/policies"
                className={`flex items-center gap-3 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all group ${
                  isActive("/admin/policies")
                    ? "bg-[#0067E0]/20 text-[#02A5F2] border border-[#02A5F2]/30 shadow-sm"
                    : "text-slate-300 hover:text-white hover:bg-slate-800/60"
                }`}
              >
                <ShieldCheck className="w-4 h-4 text-emerald-400 group-hover:scale-110 transition-transform" />
                <span>Warranty &amp; Policy</span>
              </Link>
            </>
          )}

          {/* Team & Role Management (Super Admin ONLY) */}
          {isSuperAdmin && (
            <>
              <div className="pt-3 px-3 py-1.5 text-[10px] font-bold tracking-wider uppercase text-slate-400">
                Administration
              </div>
              <Link
                href="/admin/users"
                className={`flex items-center gap-3 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all group ${
                  isActive("/admin/users")
                    ? "bg-purple-500/20 text-purple-300 border border-purple-500/30 shadow-sm"
                    : "text-slate-300 hover:text-white hover:bg-slate-800/60"
                }`}
              >
                <Users className="w-4 h-4 text-purple-400 group-hover:scale-110 transition-transform" />
                <span>Team & Roles</span>
              </Link>
            </>
          )}

          {/* Storefront */}
          <div className="pt-3 px-3 py-1.5 text-[10px] font-bold tracking-wider uppercase text-slate-400">
            Public
          </div>
          <Link
            href="/shop"
            target="_blank"
            className="flex items-center justify-between px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-300 hover:text-white hover:bg-slate-800/60 transition-all group"
          >
            <div className="flex items-center gap-3">
              <Store className="w-4 h-4 text-purple-400 group-hover:scale-110 transition-transform" />
              <span>Public Store</span>
            </div>
            <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
          </Link>
        </nav>

        {/* Current User Card in Sidebar */}
        <div className="p-3 border-t border-slate-800/80 bg-slate-900/40">
          <div className="p-3 rounded-2xl bg-[#0a192f] border border-slate-800/80 flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-slate-700 to-slate-800 border border-slate-700 flex items-center justify-center font-bold text-white text-xs shrink-0">
                {currentUser?.name ? currentUser.name.charAt(0).toUpperCase() : "A"}
              </div>
              <div className="min-w-0 flex-1">
                <div className="font-bold text-xs text-white truncate">
                  {currentUser?.name || "Administrator"}
                </div>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span
                    className={`inline-block px-1.5 py-0.2 rounded text-[9px] font-extrabold uppercase tracking-wider ${roleMeta.badgeColor}`}
                  >
                    {roleMeta.label}
                  </span>
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
              title="Sign Out"
            >
              {loggingOut ? (
                <Loader2 className="w-4 h-4 animate-spin text-rose-400" />
              ) : (
                <LogOut className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>
      </aside>

      {/* Main Body */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Navbar */}
        <header className="admin-topbar h-16 border-b border-slate-800/80 bg-[#0a192f]/80 backdrop-blur px-6 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-4">
            <div className="text-sm text-slate-400 flex items-center gap-2">
              <Layers className="w-4 h-4 text-[#02A5F2]" />
              <span className="text-white font-medium">
                Nexsolia Management System
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* User badge in topbar */}
            {currentUser && (
              <div className="hidden sm:flex items-center gap-2 px-3 py-1 rounded-xl bg-slate-900/80 border border-slate-800 text-xs">
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
                <span className="text-slate-300 font-medium">
                  {currentUser.name}
                </span>
                <span
                  className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${roleMeta.badgeColor}`}
                >
                  {roleMeta.label}
                </span>
              </div>
            )}

            {canEditSales && (
              <>
                <Link
                  href="/admin/quotations/new"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/30 transition-all"
                >
                  <FileCheck2 className="w-3.5 h-3.5" />
                  <span className="hidden lg:inline">+ New Quote</span>
                </Link>
                <Link
                  href="/admin/invoices/new"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-cyan-600/20 hover:bg-cyan-600/30 text-cyan-300 border border-cyan-500/30 transition-all"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span className="hidden lg:inline">+ New Invoice</span>
                </Link>
              </>
            )}

            {canEditProducts && (
              <Link
                href="/admin/products/new"
                className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-[#0067E0] hover:bg-[#014898] text-white shadow-md shadow-[#0067E0]/20 transition-all"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Create Product</span>
              </Link>
            )}

            {isSuperAdmin && (
              <Link
                href="/admin/users"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-purple-600/20 hover:bg-purple-600/30 text-purple-300 border border-purple-500/30 transition-all"
                title="Manage Team & Roles"
              >
                <Users className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Team</span>
              </Link>
            )}

            <Link
              href="/shop"
              target="_blank"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-all"
            >
              <span>View Store</span>
              <ExternalLink className="w-3 h-3" />
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-300 hover:text-white hover:bg-rose-600/20 hover:border-rose-500/30 border border-slate-700 transition-all"
              title="Sign Out of Admin Console"
            >
              {loggingOut ? (
                <Loader2 className="w-3 h-3 animate-spin text-rose-400" />
              ) : (
                <LogOut className="w-3 h-3 text-rose-400" />
              )}
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </header>

        {/* Unauthorized Warning Alert if redirected */}
        {unauthWarning && (
          <div className="bg-rose-500/15 border-b border-rose-500/30 px-6 py-2.5 flex items-center justify-between text-xs text-rose-300">
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0" />
              <span className="font-semibold">{unauthWarning}</span>
            </div>
            <button
              type="button"
              onClick={() => setUnauthWarning(null)}
              className="p-1 hover:text-white"
            >
              <Shield className="w-3 h-3" />
            </button>
          </div>
        )}

        {/* Content */}
        <main className="admin-main p-6 md:p-8 flex-1 overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
