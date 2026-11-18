"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { SearchResultItem, SearchFacet } from "@/lib/search";

interface HeaderSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang?: "en" | "bn";
}

const POPULAR_SEARCHES = [
  { en: "Smart Lock", bn: "স্মার্ট লক", query: "lock" },
  { en: "WiFi Switch", bn: "ওয়াইফাই সুইচ", query: "switch" },
  { en: "CCTV Camera", bn: "সিসিটিভি ক্যামেরা", query: "camera" },
  { en: "Curtain Motor", bn: "পর্দার মোটর", query: "curtain" },
  { en: "Motion Sensor", bn: "মোশন সেন্সর", query: "sensor" },
  { en: "Video Doorbell", bn: "ভিডিও ডোরবেল", query: "doorbell" },
];

const QUICK_CATEGORIES = [
  { name: "Smart Locks", slug: "smart-locks" },
  { name: "Cameras & Doorbells", slug: "security-surveillance-systems" },
  { name: "Hubs & Panels", slug: "control-voice-assistants" },
  { name: "Smart Lighting", slug: "lighting-power-systems" },
  { name: "Smart Curtains", slug: "smart-curtains-shutters" },
];

export default function HeaderSearchModal({
  isOpen,
  onClose,
  lang = "en",
}: HeaderSearchModalProps) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<SearchResultItem[]>([]);
  const [categories, setCategories] = useState<SearchFacet[]>([]);
  const [brands, setBrands] = useState<SearchFacet[]>([]);
  const [total, setTotal] = useState(0);
  const [tookMs, setTookMs] = useState(0);
  const [selectedIndex, setSelectedIndex] = useState<number>(-1);

  // Focus input when opened
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        inputRef.current?.focus();
        inputRef.current?.select();
      }, 50);
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
      setSelectedIndex(-1);
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  // Global Esc & Ctrl+K shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  // Debounced search query fetch
  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      setCategories([]);
      setBrands([]);
      setTotal(0);
      setTookMs(0);
      setLoading(false);
      return;
    }

    setLoading(true);
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/search?q=${encodeURIComponent(query.trim())}&limit=8`,
          { signal: controller.signal }
        );
        if (res.ok) {
          const data = await res.json();
          setResults(data.products || []);
          setCategories(data.categories || []);
          setBrands(data.brands || []);
          setTotal(data.total || 0);
          setTookMs(data.tookMs || 0);
          setSelectedIndex(-1);
        }
      } catch (err: any) {
        if (err.name !== "AbortError") {
          console.error("Search fetch error:", err);
        }
      } finally {
        setLoading(false);
      }
    }, 150);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  // Navigate to full shop search
  const handleViewAll = useCallback(
    (q?: string) => {
      const targetQuery = (q || query).trim();
      onClose();
      if (targetQuery) {
        router.push(`/shop?s=${encodeURIComponent(targetQuery)}`);
      } else {
        router.push("/shop");
      }
    },
    [query, onClose, router]
  );

  // Keyboard navigation through search results
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((prev) =>
        prev < results.length - 1 ? prev + 1 : prev
      );
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex((prev) => (prev > 0 ? prev - 1 : -1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (selectedIndex >= 0 && results[selectedIndex]) {
        onClose();
        router.push(`/product/${results[selectedIndex].slug}`);
      } else {
        handleViewAll();
      }
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[9999] flex items-start justify-center pt-16 sm:pt-24 px-4 pb-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Product Search"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-950/80 backdrop-blur-md transition-opacity animate-in fade-in duration-200"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Modal Dialog */}
      <div className="relative w-full max-w-2xl bg-[#0B1528] border border-slate-700/60 rounded-3xl shadow-2xl shadow-cyan-950/50 overflow-hidden z-10 flex flex-col max-h-[85vh] animate-in zoom-in-95 duration-150">
        {/* Search Header Bar */}
        <div className="flex items-center gap-3 px-5 py-4 border-b border-slate-800/80 bg-slate-900/60">
          <span className="text-[#02A5F2]">
            <svg
              className="w-5 h-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.3-4.3" />
            </svg>
          </span>

          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={
              lang === "en"
                ? "Search smart locks, switches, cameras, sensors..."
                : "স্মার্ট লক, সুইচ, ক্যামেরা, সেন্সর খুঁজুন..."
            }
            className="flex-1 bg-transparent text-white placeholder-slate-400 text-base sm:text-lg focus:outline-none focus:ring-0 border-none"
            autoComplete="off"
            spellCheck="false"
          />

          {loading && (
            <div className="w-5 h-5 border-2 border-[#02A5F2] border-t-transparent rounded-full animate-spin shrink-0" />
          )}

          {query && !loading && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                inputRef.current?.focus();
              }}
              className="p-1 text-slate-400 hover:text-white rounded-md transition-colors"
              aria-label="Clear input"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white border border-slate-700 transition-colors"
          >
            ESC
          </button>
        </div>

        {/* Modal Body / Results */}
        <div
          ref={listRef}
          className="flex-1 overflow-y-auto divide-y divide-slate-800/50 p-3 sm:p-4 space-y-4 text-sm"
        >
          {/* 1. Empty Query State: Suggestions */}
          {!query.trim() && (
            <div className="py-4 px-2 space-y-6">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-1.5">
                  <svg className="w-3.5 h-3.5 text-[#02A5F2]" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                  </svg>
                  {lang === "en" ? "Trending Searches" : "জনপ্রিয় অনুসন্ধান"}
                </p>
                <div className="flex flex-wrap gap-2">
                  {POPULAR_SEARCHES.map((item) => (
                    <button
                      key={item.query}
                      type="button"
                      onClick={() => setQuery(item.query)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-800/80 hover:bg-[#02A5F2]/20 hover:text-[#02A5F2] hover:border-[#02A5F2]/50 text-slate-200 border border-slate-700/60 text-xs font-medium transition-all"
                    >
                      <svg className="w-3 h-3 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <circle cx="11" cy="11" r="8" />
                        <path d="m21 21-4.3-4.3" />
                      </svg>
                      {item[lang]}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-1.5">
                  <svg className="w-3.5 h-3.5 text-cyan-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect width="7" height="7" x="3" y="3" rx="1" />
                    <rect width="7" height="7" x="14" y="3" rx="1" />
                    <rect width="7" height="7" x="14" y="14" rx="1" />
                    <rect width="7" height="7" x="3" y="14" rx="1" />
                  </svg>
                  {lang === "en" ? "Top Categories" : "ক্যাটাগরি সমূহ"}
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {QUICK_CATEGORIES.map((cat) => (
                    <button
                      key={cat.slug}
                      type="button"
                      onClick={() => {
                        onClose();
                        router.push(`/product-category/${cat.slug}`);
                      }}
                      className="flex items-center justify-between p-2.5 rounded-xl bg-slate-800/50 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 text-left transition-all group"
                    >
                      <span className="text-xs font-medium text-slate-200 group-hover:text-[#02A5F2]">
                        {cat.name}
                      </span>
                      <span className="text-slate-500 group-hover:text-slate-300">→</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 2. Results Found */}
          {query.trim() && results.length > 0 && (
            <div className="space-y-4">
              {/* Meta stats bar */}
              <div className="flex items-center justify-between px-2 pt-1 text-xs text-slate-400">
                <span>
                  {total} {total === 1 ? "match" : "matches"} found{" "}
                  <span className="text-slate-500">({tookMs}ms)</span>
                </span>
                <span className="hidden sm:inline text-slate-500">
                  Use ↑↓ to navigate, ↵ to open
                </span>
              </div>

              {/* Category & Brand Pills */}
              {(categories.length > 0 || brands.length > 0) && (
                <div className="flex flex-wrap gap-1.5 px-2">
                  {categories.slice(0, 3).map((cat) => (
                    <button
                      key={cat.slug}
                      type="button"
                      onClick={() => {
                        onClose();
                        router.push(`/product-category/${cat.slug}`);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-cyan-950/40 border border-cyan-800/40 text-cyan-300 hover:bg-cyan-900/60 text-xs font-medium transition-colors"
                    >
                      {cat.name} ({cat.count})
                    </button>
                  ))}
                  {brands.slice(0, 3).map((b) => (
                    <button
                      key={b.slug}
                      type="button"
                      onClick={() => {
                        onClose();
                        router.push(`/brand/${b.slug}`);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-slate-800 border border-slate-700 text-slate-300 hover:bg-slate-700 text-xs font-medium transition-colors"
                    >
                      {b.name} ({b.count})
                    </button>
                  ))}
                </div>
              )}

              {/* Product Rows */}
              <div className="space-y-1">
                {results.map((product, idx) => {
                  const isSelected = selectedIndex === idx;
                  return (
                    <Link
                      key={product.id}
                      href={`/product/${product.slug}`}
                      onClick={onClose}
                      onMouseEnter={() => setSelectedIndex(idx)}
                      className={`flex items-center gap-3.5 p-2.5 rounded-2xl transition-all border ${
                        isSelected
                          ? "bg-[#02A5F2]/15 border-[#02A5F2]/50 shadow-md shadow-[#02A5F2]/10"
                          : "bg-slate-900/40 hover:bg-slate-800/70 border-slate-800/60"
                      }`}
                    >
                      {/* Product Thumbnail */}
                      <div className="relative w-14 h-14 rounded-xl bg-slate-950 border border-slate-800 shrink-0 overflow-hidden flex items-center justify-center">
                        {product.primaryImage ? (
                          <Image
                            src={product.primaryImage}
                            alt={product.name}
                            fill
                            sizes="56px"
                            className="object-cover"
                            loading="lazy"
                          />
                        ) : (
                          <span className="text-xs text-slate-500">No img</span>
                        )}
                      </div>

                      {/* Info */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-0.5">
                          {product.brands?.[0]?.name && (
                            <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-400 bg-cyan-950/60 px-1.5 py-0.5 rounded">
                              {product.brands[0].name}
                            </span>
                          )}
                          {product.sku && (
                            <span className="text-[10px] text-slate-500 font-mono">
                              {product.sku}
                            </span>
                          )}
                        </div>
                        <h4 className="text-xs sm:text-sm font-semibold text-white truncate line-clamp-1">
                          {product.name}
                        </h4>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-xs font-bold text-[#02A5F2]">
                            {product.price > 0
                              ? `${product.currencySymbol}${product.price.toLocaleString()}`
                              : "Contact Us for Price"}
                          </span>
                          {product.salePrice && product.salePrice < product.regularPrice && (
                            <span className="text-[11px] text-slate-500 line-through">
                              {product.currencySymbol}
                              {product.regularPrice.toLocaleString()}
                            </span>
                          )}
                          <span
                            className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium ${
                              product.inStock
                                ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/30"
                                : "bg-rose-500/10 text-rose-400 border border-rose-500/30"
                            }`}
                          >
                            {product.inStock ? "In stock" : "Out of stock"}
                          </span>
                        </div>
                      </div>

                      {/* Arrow / Jump indicator */}
                      <span className="text-slate-500 shrink-0 pr-1">
                        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M5 12h14" />
                          <path d="m12 5 7 7-7 7" />
                        </svg>
                      </span>
                    </Link>
                  );
                })}
              </div>
            </div>
          )}

          {/* 3. No Results State */}
          {query.trim() && !loading && results.length === 0 && (
            <div className="py-12 px-4 text-center space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-slate-800/80 border border-slate-700/80 text-slate-400 flex items-center justify-center mx-auto">
                <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="11" cy="11" r="8" />
                  <path d="m21 21-4.3-4.3" />
                  <path d="m8 11 6 0" />
                </svg>
              </div>
              <div>
                <p className="text-white font-semibold text-base">
                  {lang === "en" ? `No results for "${query}"` : `"${query}" এর জন্য কিছু পাওয়া যায়নি`}
                </p>
                <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                  {lang === "en"
                    ? "Try searching with different keywords like 'lock', 'tuya', 'switch', or 'cctv'."
                    : "ভিন্ন শব্দ যেমন 'লক', 'তুয়া', 'সুইচ' অথবা 'ক্যামেরা' দিয়ে চেষ্টা করুন।"}
                </p>
              </div>
              <div className="flex justify-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition-colors"
                >
                  Clear search
                </button>
                <button
                  type="button"
                  onClick={() => handleViewAll("")}
                  className="px-4 py-2 rounded-xl bg-[#02A5F2] hover:bg-[#02A5F2]/90 text-white text-xs font-semibold transition-colors"
                >
                  Browse all products
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-5 py-3.5 bg-slate-900/90 border-t border-slate-800 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2 text-slate-400">
            <span className="inline-flex items-center gap-1 font-mono text-[11px] bg-slate-800 px-1.5 py-0.5 rounded border border-slate-700">
              ↵ Enter
            </span>
            <span className="hidden sm:inline">to view all results in shop</span>
          </div>

          <button
            type="button"
            onClick={() => handleViewAll()}
            className="inline-flex items-center gap-1 text-[#02A5F2] hover:text-[#02A5F2]/80 font-bold transition-colors"
          >
            <span>
              {query.trim() && total > 0
                ? `View all ${total} results`
                : "Open Shop Archive"}
            </span>
            <span>→</span>
          </button>
        </div>
      </div>
    </div>
  );
}

