import React from "react";
import Link from "next/link";
import { Home, ShoppingBag, ArrowLeft } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 pt-36 pb-20">
      <div className="max-w-md w-full text-center space-y-6">
        <div className="inline-flex items-center justify-center w-24 h-24 rounded-3xl bg-[#02A5F2]/10 text-[#02A5F2] text-4xl font-black border border-[#02A5F2]/20 shadow-xl shadow-[#02A5F2]/10">
          404
        </div>
        <div className="space-y-2">
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            Page Not Found
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            The page or product you requested cannot be found or may have been moved.
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#02A5F2] hover:bg-[#0090d4] text-white font-semibold text-xs tracking-wider uppercase transition-all shadow-lg shadow-[#02A5F2]/25 hover:shadow-none hover:translate-y-0.5"
          >
            <Home className="w-4 h-4" />
            Back to Home
          </Link>
          <Link
            href="/shop"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-white font-semibold text-xs tracking-wider uppercase transition-all"
          >
            <ShoppingBag className="w-4 h-4" />
            Browse Shop
          </Link>
        </div>
      </div>
    </div>
  );
}

