"use client";

import React, { useState, Suspense } from "react";
import Link from "next/link";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import {
  Lock,
  Mail,
  Eye,
  EyeOff,
  ShieldAlert,
  ArrowRight,
  Loader2,
  Store,
  CheckCircle2,
  ShieldCheck,
} from "lucide-react";

function LoginForm() {
  const searchParams = useSearchParams();
  const nextUrl = searchParams.get("next") || "/admin";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password) {
      setError("Please enter your account password.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/admin/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          password,
          rememberMe,
        }),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok || !data.success) {
        setError(data.error || "Incorrect credentials. Access denied.");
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
        <div className="flex justify-center mb-1">
          <Link href="/" className="inline-block group" title="Return to Nexsolia Storefront">
            <Image
              src="/nexsolia-logo-dark.png"
              alt="Nexsolia"
              width={220}
              height={64}
              className="h-11 w-auto object-contain transition-transform group-hover:scale-105"
              priority
            />
          </Link>
        </div>
        <div>
          <h1 className="text-xl font-black text-white tracking-tight flex items-center justify-center gap-2">
            <span className="inline-block w-2 h-2 rounded-full bg-[#02A5F2] animate-pulse" />
            Admin Portal
          </h1>
          <p className="text-xs text-slate-400 mt-1 font-medium">
            Sign in with your role-based administrator account
          </p>
        </div>
      </div>

      {/* Error Alert */}
      {error && (
        <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2.5">
          <ShieldAlert className="w-4 h-4 shrink-0 text-rose-400" />
          <span className="font-medium">{error}</span>
        </div>
      )}

      {/* Success Alert */}
      {success && (
        <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2.5">
          <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
          <span className="font-medium">Authentication verified! Entering console...</span>
        </div>
      )}

      {/* Form */}
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Email or Username */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-2">
            Email or Username
          </label>
          <div className="relative">
            <input
              type="text"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@nexsolia.com"
              disabled={loading || success}
              autoFocus
              autoComplete="username"
              className="w-full pl-11 pr-4 py-3 rounded-2xl bg-slate-900 border border-slate-700/80 text-white placeholder-slate-600 focus:outline-none focus:border-[#02A5F2] focus:ring-2 focus:ring-[#02A5F2]/20 text-sm transition-all"
            />
            <Mail className="w-4 h-4 text-slate-500 absolute left-4 top-1/2 -translate-y-1/2" />
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            Leave blank or enter &apos;admin&apos; for default Super Admin
          </p>
        </div>

        {/* Password */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-2">
            Password
          </label>
          <div className="relative">
            <input
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••••••••••"
              disabled={loading || success}
              autoComplete="current-password"
              className="w-full pl-11 pr-12 py-3 rounded-2xl bg-slate-900 border border-slate-700/80 text-white placeholder-slate-600 focus:outline-none focus:border-[#02A5F2] focus:ring-2 focus:ring-[#02A5F2]/20 text-sm transition-all"
            />
            <Lock className="w-4 h-4 text-slate-500 absolute left-4 top-1/2 -translate-y-1/2" />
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

        {/* Options */}
        <div className="flex items-center justify-between text-xs pt-1">
          <label className="flex items-center gap-2 text-slate-400 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              disabled={loading || success}
              className="rounded border-slate-700 bg-slate-900 text-[#0067E0] focus:ring-[#0067E0] w-4 h-4"
            />
            <span>Remember session for 30 days</span>
          </label>
        </div>

        {/* Submit */}
        <button
          type="submit"
          disabled={loading || success}
          className="w-full py-3.5 px-6 rounded-2xl bg-gradient-to-r from-[#0067E0] to-[#02A5F2] hover:opacity-95 text-white font-bold text-sm shadow-xl shadow-[#0067E0]/25 flex items-center justify-center gap-2 transition-all transform active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Verifying credentials...</span>
            </>
          ) : success ? (
            <>
              <CheckCircle2 className="w-4 h-4" />
              <span>Access Granted</span>
            </>
          ) : (
            <>
              <span>Sign In to Admin</span>
              <ArrowRight className="w-4 h-4" />
            </>
          )}
        </button>
      </form>

      {/* Footer / Storefront link */}
      <div className="pt-4 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-400">
        <Link
          href="/shop"
          className="hover:text-slate-200 transition-colors inline-flex items-center gap-1.5"
        >
          <Store className="w-3.5 h-3.5 text-purple-400" />
          <span>Return to Storefront</span>
        </Link>
        <span className="text-[11px] text-slate-400">Role-Based Auth Active</span>
      </div>
    </div>
  );
}

export default function AdminLoginPage() {
  return (
    <div className="min-h-screen bg-[#071324] flex items-center justify-center p-4 relative overflow-hidden">
      {/* Background Glows */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-[#0067E0]/15 rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute bottom-10 right-10 w-80 h-80 bg-[#02A5F2]/10 rounded-full blur-[100px] pointer-events-none" />

      <Suspense
        fallback={
          <div className="w-full max-w-md p-8 rounded-3xl bg-[#0a192f]/90 border border-slate-800 flex items-center justify-center min-h-[400px]">
            <Loader2 className="w-8 h-8 animate-spin text-[#02A5F2]" />
          </div>
        }
      >
        <LoginForm />
      </Suspense>
    </div>
  );
}
