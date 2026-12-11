import React, { Suspense } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Package,
  ShoppingCart,
  DollarSign,
  AlertTriangle,
  ArrowRight,
  PlusCircle,
  Database,
  CheckCircle2,
  Clock,
  Check,
  TrendingUp,
  Target,
  FileCheck2,
  FileText,
  Wallet,
} from "lucide-react";
import { getAdminStats, getDbStatus } from "@/lib/db";
import { getErpDashboardStats } from "@/lib/erp";

function getImageUrl(img: any): string {
  if (!img) return "";
  if (typeof img === "string") return img;
  if (typeof img === "object") return img.src || img.thumb || img.url || "";
  return String(img);
}

function DashboardSkeleton() {
  return (
    <div className="space-y-8 animate-pulse">
      {/* Banner Skeleton */}
      <div className="h-24 bg-gradient-to-r from-[#0d223f] to-[#0a192f] border border-blue-900/40 rounded-2xl" />

      {/* KPI Cards Skeleton */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="h-32 bg-[#0a192f] border border-slate-800/80 rounded-2xl" />
        ))}
      </div>

      {/* Tables Skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 h-96 bg-[#0a192f] border border-slate-800/80 rounded-2xl" />
        <div className="h-96 bg-[#0a192f] border border-slate-800/80 rounded-2xl" />
      </div>
    </div>
  );
}

async function DashboardContent() {
  const [stats, dbStatus, erpStats] = await Promise.all([
    getAdminStats(),
    getDbStatus(),
    getErpDashboardStats(),
  ]);

  return (
    <div className="space-y-8">
      {/* Database Engine Banner */}
      <div className="p-4 md:p-5 rounded-2xl bg-gradient-to-r from-[#0d223f] to-[#0a192f] border border-blue-900/40 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-xl">
        <div className="flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-[#0067E0]/20 border border-[#0067E0]/40 flex items-center justify-center shrink-0">
            <Database className="w-5 h-5 text-[#02A5F2]" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-white text-base">
                Database Engine: {dbStatus.connected ? "PostgreSQL (Live Online)" : "Synchronized Local & Postgres Ready"}
              </span>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${
                  dbStatus.connected
                    ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                    : "bg-blue-500/20 text-blue-300 border border-blue-500/30"
                }`}
              >
                {dbStatus.engine}
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Integrated with PostgreSQL schema (`nexsolia_products` & `nexsolia_orders`). Run `npm run db:seed` anytime to sync directly with your PostgreSQL instance.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0 text-xs text-slate-300 bg-slate-900/60 px-3.5 py-2 rounded-xl border border-slate-800">
          <div>
            <span className="text-slate-500 block text-[10px]">PRODUCTS</span>
            <span className="font-bold text-white text-sm">{stats.totalProducts}</span>
          </div>
          <div className="w-px h-6 bg-slate-800" />
          <div>
            <span className="text-slate-500 block text-[10px]">ORDERS</span>
            <span className="font-bold text-white text-sm">{stats.totalOrders}</span>
          </div>
        </div>
      </div>

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {/* Total Revenue */}
        <div className="p-5 rounded-2xl bg-[#0a192f] border border-slate-800/80 shadow-lg relative overflow-hidden">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Total Revenue
            </span>
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-white">
            ৳{stats.totalRevenue.toLocaleString()}
          </div>
          <div className="mt-2 text-xs text-slate-400 flex items-center gap-1.5">
            <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
            <span>From completed & active orders</span>
          </div>
        </div>

        {/* Total Orders */}
        <div className="p-5 rounded-2xl bg-[#0a192f] border border-slate-800/80 shadow-lg">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Total Orders
            </span>
            <div className="w-8 h-8 rounded-lg bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
              <ShoppingCart className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-white">{stats.totalOrders}</div>
          <div className="mt-2 text-xs text-slate-400 flex items-center gap-2">
            <span className="text-amber-400 font-medium">{stats.pendingOrders} pending</span>
            <span>•</span>
            <span className="text-blue-400 font-medium">{stats.processingOrders} active</span>
          </div>
        </div>

        {/* Total Products */}
        <div className="p-5 rounded-2xl bg-[#0a192f] border border-slate-800/80 shadow-lg">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Catalog Items
            </span>
            <div className="w-8 h-8 rounded-lg bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400">
              <Package className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-white">{stats.totalProducts}</div>
          <div className="mt-2 text-xs text-slate-400 flex items-center gap-2">
            <span className="text-emerald-400 font-medium">{stats.inStockProducts} in stock</span>
            {stats.outOfStockProducts > 0 && (
              <>
                <span>•</span>
                <span className="text-rose-400 font-medium">{stats.outOfStockProducts} out</span>
              </>
            )}
          </div>
        </div>

        {/* Low Stock Alert */}
        <div className="p-5 rounded-2xl bg-[#0a192f] border border-slate-800/80 shadow-lg">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Inventory Alert
            </span>
            <div className="w-8 h-8 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-amber-400">
            {stats.lowStockProducts}
          </div>
          <div className="mt-2 text-xs text-slate-400">
            <span>Items with ≤ 5 units in stock</span>
          </div>
        </div>
      </div>

      {/* ERP CRM, Quotations & Invoice Receivables Strip */}
      <div className="rounded-2xl bg-[#0a192f] border border-slate-800/80 p-5 shadow-lg space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-white">
              Nexsolia ERP Operations Pipeline
            </h2>
            <p className="text-xs text-slate-400">
              CRM leads, active proposals, corporate billing, and receivables ({erpStats.totalClients} clients · {erpStats.totalServices} active services)
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <Link
              href="/admin/customers"
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700"
            >
              Client Directory
            </Link>
            <Link
              href="/admin/services"
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700"
            >
              Services Catalog
            </Link>
            <Link
              href="/admin/policies"
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700"
            >
              Warranty Policies
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Link
            href="/admin/leads"
            className="p-4 rounded-xl bg-slate-900/70 border border-slate-800 hover:border-emerald-500/40 transition-colors"
          >
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span className="uppercase tracking-wider font-semibold">Open Leads</span>
              <Target className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="text-xl font-extrabold text-white mt-1.5">
              {erpStats.openLeadsCount} active{" "}
              <span className="text-xs font-normal text-slate-400">
                ({erpStats.wonLeadsCount} won)
              </span>
            </div>
            <div className="text-xs text-emerald-400 mt-1">
              Est. Pipeline: ৳{erpStats.pipelineValue.toLocaleString()}
            </div>
          </Link>

          <Link
            href="/admin/quotations"
            className="p-4 rounded-xl bg-slate-900/70 border border-slate-800 hover:border-cyan-500/40 transition-colors"
          >
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span className="uppercase tracking-wider font-semibold">Active Quotations</span>
              <FileCheck2 className="w-4 h-4 text-cyan-400" />
            </div>
            <div className="text-xl font-extrabold text-white mt-1.5">
              {erpStats.activeQuotationsCount}{" "}
              <span className="text-xs font-normal text-slate-400">
                / {erpStats.totalQuotations} total
              </span>
            </div>
            <div className="text-xs text-cyan-300 mt-1">
              Open Value: ৳{erpStats.quotesValue.toLocaleString()}
            </div>
          </Link>

          <Link
            href="/admin/invoices"
            className="p-4 rounded-xl bg-slate-900/70 border border-slate-800 hover:border-blue-500/40 transition-colors"
          >
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span className="uppercase tracking-wider font-semibold">ERP Billed ({erpStats.totalInvoices})</span>
              <FileText className="w-4 h-4 text-[#02A5F2]" />
            </div>
            <div className="text-xl font-extrabold text-white mt-1.5">
              ৳{erpStats.totalInvoiced.toLocaleString()}
            </div>
            <div className="text-xs text-emerald-400 mt-1">
              Collected: ৳{erpStats.totalCollected.toLocaleString()}
            </div>
          </Link>

          <Link
            href="/admin/invoices"
            className="p-4 rounded-xl bg-slate-900/70 border border-slate-800 hover:border-amber-500/40 transition-colors"
          >
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span className="uppercase tracking-wider font-semibold">Receivables Due</span>
              <Wallet className="w-4 h-4 text-amber-400" />
            </div>
            <div className="text-xl font-extrabold text-amber-400 mt-1.5">
              ৳{erpStats.totalDue.toLocaleString()}
            </div>
            <div className="text-xs text-slate-400 mt-1">
              Open invoice balance to collect
            </div>
          </Link>
        </div>
      </div>

      {/* Main Content Grid: Recent Orders & Low Stock */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Recent Orders (2 Columns) */}
        <div className="lg:col-span-2 rounded-2xl bg-[#0a192f] border border-slate-800/80 overflow-hidden shadow-lg">
          <div className="p-5 border-b border-slate-800/80 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-white">Recent Orders</h2>
              <p className="text-xs text-slate-400">
                Latest customer orders across Bangladesh
              </p>
            </div>
            <Link
              href="/admin/orders"
              className="text-xs font-semibold text-[#02A5F2] hover:text-[#0067E0] flex items-center gap-1 transition-colors"
            >
              <span>View All</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="divide-y divide-slate-800/60">
            {stats.recentOrders.length === 0 ? (
              <div className="p-8 text-center text-slate-500 text-sm">
                No orders registered yet.
              </div>
            ) : (
              stats.recentOrders.map((order: any) => {
                const statusStyles: Record<string, string> = {
                  pending: "bg-amber-500/10 text-amber-400 border-amber-500/20",
                  processing: "bg-blue-500/10 text-blue-400 border-blue-500/20",
                  completed: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
                  cancelled: "bg-rose-500/10 text-rose-400 border-rose-500/20",
                };

                return (
                  <div
                    key={order.id}
                    className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-800/30 transition-colors"
                  >
                    <div className="flex items-start gap-3.5">
                      <div className="w-10 h-10 rounded-xl bg-slate-800 border border-slate-700/60 flex items-center justify-center shrink-0 text-slate-300 font-bold text-xs">
                        #{order.order_number.replace("NEX-", "")}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-white text-sm">
                            {order.customer_name}
                          </span>
                          <span
                            className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border uppercase tracking-wider ${
                              statusStyles[order.status] || "bg-slate-800 text-slate-300"
                            }`}
                          >
                            {order.status}
                          </span>
                        </div>
                        <div className="text-xs text-slate-400 mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
                          <span>{order.customer_phone}</span>
                          <span>•</span>
                          <span>{order.city}</span>
                          <span>•</span>
                          <span>{order.items?.length || 0} item(s)</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center border-t sm:border-0 pt-3 sm:pt-0 border-slate-800/60">
                      <div className="text-sm font-bold text-white">
                        ৳{order.total_amount.toLocaleString()}
                      </div>
                      <Link
                        href={`/admin/orders/${order.id}`}
                        className="text-xs text-[#02A5F2] hover:underline font-medium mt-0.5"
                      >
                        Inspect Details
                      </Link>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Low Stock Items (1 Column) */}
        <div className="rounded-2xl bg-[#0a192f] border border-slate-800/80 overflow-hidden shadow-lg flex flex-col">
          <div className="p-5 border-b border-slate-800/80 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-white">Low Stock Watch</h2>
              <p className="text-xs text-slate-400">Inventory needing restock</p>
            </div>
            <span className="text-xs font-bold text-amber-400 px-2 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/20">
              {stats.lowStockProducts} alerts
            </span>
          </div>

          <div className="divide-y divide-slate-800/60 flex-1">
            {stats.lowStockList.length === 0 ? (
              <div className="p-8 text-center text-slate-500 text-sm">
                All inventory levels are healthy.
              </div>
            ) : (
              stats.lowStockList.map((prod: any) => (
                <div
                  key={prod.id}
                  className="p-4 flex items-center justify-between gap-3 hover:bg-slate-800/30 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-lg bg-slate-800 border border-slate-700/60 flex items-center justify-center shrink-0 overflow-hidden relative">
                      {getImageUrl(prod.primary_image) ? (
                        <Image
                          src={getImageUrl(prod.primary_image)}
                          alt={prod.name}
                          fill
                          className="object-cover"
                        />
                      ) : (
                        <Package className="w-5 h-5 text-slate-500" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="text-xs font-semibold text-white truncate max-w-[180px]">
                        {prod.name}
                      </h3>
                      <div className="text-[11px] text-slate-400 mt-0.5">
                        ৳{prod.price.toLocaleString()}
                      </div>
                    </div>
                  </div>

                  <div className="shrink-0 text-right">
                    <span className="inline-block text-xs font-bold text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded-lg">
                      {prod.stock_count} left
                    </span>
                    <Link
                      href={`/admin/products/${prod.id}/edit`}
                      className="block text-[11px] text-[#02A5F2] hover:underline mt-1 font-medium"
                    >
                      Update
                    </Link>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="p-4 border-t border-slate-800 bg-[#0d223f]/40">
            <Link
              href="/admin/products"
              className="w-full py-2 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 text-center block transition-colors"
            >
              View Full Product Catalog ({stats.totalProducts})
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function AdminDashboardPage() {
  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {/* Page Title & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight">
            Dashboard Overview
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Real-time catalog metrics, inventory alerts, and sales performance.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/admin/quotations/new"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-600/20 transition-all"
          >
            <FileCheck2 className="w-4 h-4" />
            <span>New Quotation</span>
          </Link>
          <Link
            href="/admin/invoices/new"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold bg-cyan-600 hover:bg-cyan-500 text-white shadow-lg shadow-cyan-600/20 transition-all"
          >
            <FileText className="w-4 h-4" />
            <span>New Invoice</span>
          </Link>
          <Link
            href="/admin/products/new"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold bg-[#0067E0] hover:bg-[#014898] text-white shadow-lg shadow-[#0067E0]/25 transition-all"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Add Product</span>
          </Link>
          <Link
            href="/admin/orders"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700/80 transition-all"
          >
            <ShoppingCart className="w-4 h-4 text-amber-400" />
            <span>Manage Orders</span>
          </Link>
        </div>
      </div>

      {/* Dynamic Content Wrapped in Suspense */}
      <Suspense fallback={<DashboardSkeleton />}>
        <DashboardContent />
      </Suspense>
    </div>
  );
}
