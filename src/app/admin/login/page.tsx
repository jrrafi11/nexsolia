"use client";

import React, { useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Lock,
  Eye,
  EyeOff,
  ShieldAlert,
  ArrowRight,
  Loader2,
  Store,
  CheckCircle2,
} from "lucide-react";

function LoginForm() {
  const searchParams = useSearchParams();
  const nextUrl = searchParams.get("next") || "/admin";

  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password) {
      setError("Please enter the admin password.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/admin/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password, rememberMe }),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok || !data.success) {
        setError(data.error || "Incorrect password. Access denied.");
        setLoading(false);
        return;
      }

      setSuccess(true);
      // Hard navigation to ensure cookies are immediately picked up by proxy
      setTimeout(() => {
        window.location.href = nextUrl;
      }, 300);
    } catch {
      setError("Unable to authenticate. Please check your internet connection.");
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md p-8 rounded-3xl bg-[#0a192f]/90 border border-slate-800 shadow-2xl backdrop-blur-xl relative z-10 space-y-6">
      {/* Brand Header */}
      <div className="text-center space-y-3">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-[#0067E0] to-[#02A5F2] text-white shadow-xl shadow-[#0067E0]/30 mx-auto">
          <Lock className="w-8 h-8" />
        </div>
        <div>
          <h1 className="text-2xl font-black text-white tracking-tight">
            Nexsolia Admin Console
          </h1>
          <p className="text-xs text-slate-400 mt-1 font-medium">
            Enter the authorized master password to access system controls
          </p>
        </div>
      </div>

      {/* Error Alert */}
      {error && (
        <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2.5 animate-shake">
          <ShieldAlert className="w-4 h-4 shrink-0 text-rose-400" />
          <span className="font-medium">{error}</span>
        </div>
      )}

      {/* Success Alert */}
      {success && (
        <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2.5">
          <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
          <span className="font-medium">Password verified! Entering console...</span>
        </div>
      )}

      {/* Form */}
      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-2">
            Admin Master Password
          </label>
          <div className="relative">
            <input
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••••••••••"
              disabled={loading || success}
              autoFocus
              className="w-full px-4 py-3.5 pr-12 rounded-2xl bg-slate-900 border border-slate-700/80 text-white placeholder-slate-600 focus:outline-none focus:border-[#02A5F2] focus:ring-2 focus:ring-[#02A5F2]/20 text-sm transition-all"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              tabIndex={-1}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-white transition-colors"
            >
              {showPassword ? (
                <EyeOff className="w-4 h-4" />
              ) : (
                <Eye className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs">
          <label className="flex items-center gap-2 text-slate-400 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="w-4 h-4 rounded bg-slate-900 border-slate-700 text-[#0067E0] focus:ring-0 cursor-pointer"
            />
            <span>Remember session for 30 days</span>
          </label>
        </div>

        <button
          type="submit"
          disabled={loading || success}
          className="w-full flex items-center justify-center gap-2 py-3.5 px-4 rounded-2xl bg-gradient-to-r from-[#0067E0] to-[#02A5F2] hover:from-[#0055b8] hover:to-[#008ecc] text-white font-bold text-sm shadow-xl shadow-[#0067E0]/25 transition-all disabled:opacity-50 disabled:cursor-not-allowed hover:shadow-none hover:translate-y-0.5"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Verifying Credentials...</span>
            </>
          ) : success ? (
            <>
              <CheckCircle2 className="w-4 h-4" />
              <span>Access Granted</span>
            </>
          ) : (
            <>
              <span>Unlock Admin Console</span>
              <ArrowRight className="w-4 h-4" />
            </>
          )}
        </button>
      </form>

      {/* Footer Back Link */}
      <div className="pt-2 text-center border-t border-slate-800/80">
        <Link
          href="/shop"
          className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white transition-colors"
        >
          <Store className="w-3.5 h-3.5 text-slate-500" />
          <span>Return to Nexsolia Public Store</span>
        </Link>
      </div>
    </div>
  );
}

function LoginFormSkeleton() {
  return (
    <div className="w-full max-w-md p-8 rounded-3xl bg-[#0a192f] border border-slate-800 shadow-2xl animate-pulse space-y-6">
      <div className="w-16 h-16 rounded-2xl bg-slate-800 mx-auto" />
      <div className="space-y-2 text-center">
        <div className="h-6 bg-slate-800 rounded w-48 mx-auto" />
        <div className="h-4 bg-slate-800 rounded w-64 mx-auto" />
      </div>
      <div className="h-12 bg-slate-800 rounded-2xl" />
      <div className="h-12 bg-slate-800 rounded-2xl" />
    </div>
  );
}

export default function AdminLoginPage() {
  return (
    <div className="min-h-screen bg-[#071324] flex items-center justify-center p-4 relative overflow-hidden">
      {/* Background ambient lighting */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-gradient-to-br from-[#0067E0]/15 to-[#02A5F2]/10 rounded-full blur-3xl pointer-events-none" />

      <Suspense fallback={<LoginFormSkeleton />}>
        <LoginForm />
      </Suspense>
    </div>
  );
}
