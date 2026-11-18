"use client";

import Link from "next/link";
import {
  Compass,
  Target,
  ShieldCheck,
  ArrowRight,
  Sparkles,
  MapPin,
  Cpu,
  Layers,
  Award,
  Zap,
} from "lucide-react";
import AboutAuraSection from "@/components/home/AboutAuraSection";
import AdvisoryBoardSection from "@/components/about/AdvisoryBoardSection";
import FlowSection from "@/components/home/FlowSection";
import PartnersSection from "@/components/home/PartnersSection";
import SectorsSection from "@/components/home/SectorsSection";
import FinalCtaSection from "@/components/home/FinalCtaSection";
import { useLanguage } from "@/context/LanguageContext";

const ABOUT_PAGE_I18N = {
  en: {
    badge: "About NEXSOLIA — Intelligent Automation",
    h1a: "A Solution-Based Company",
    h1b: "Designing Around Your Needs",
    desc: "NEXSOLIA (Nexus Solution for Intelligent Automation) is a full-spectrum custom automation engineering company in Bangladesh. We design tailored solutions per customer requirements — including Smart Home Solutions, Smart Office Automation, Building Management Systems (BMS), central VRF/KNX control, and custom industrial IoT.",
    ctaAdvisors: "Meet Our Advisory Board",
    ctaContact: "Book Free Consultation",
    cardHeader: "Nexsolia Engineering Standards",
    cardLocation: "Mirpur DOHS, Dhaka · Serving All Bangladesh",
    stats: [
      { val: "Custom", label: "Engineered Per Client Need", icon: "cpu" },
      { val: "৳0 / mo", label: "Zero Monthly Subscriptions", icon: "zap" },
      { val: "3 Years", label: "Replacement Warranty", icon: "award" },
      { val: "100%", label: "Retrofit, KNX & BMS Ready", icon: "layers" },
    ],
    pillarsKicker: "Our Foundation",
    pillarsTitle: "Built on Engineering Rigor & Global Governance",
    pillars: [
      {
        num: "01",
        title: "Our Vision",
        desc: "To redefine intelligent living and enterprise automation across Bangladesh — blending architectural elegance, local IPS resilience, and zero-subscription smart ecosystems.",
      },
      {
        num: "02",
        title: "Our Mission",
        desc: "To engineer custom-built Smart Home, Smart Office, Building Management (BMS), and Industrial IoT systems tailored precisely to every client’s floor plan, workflow, and BDT budget.",
      },
      {
        num: "03",
        title: "Governance & Advisory",
        desc: "Guided by eminent academic leadership and international technology consultants, Nexsolia upholds global standards of research-driven innovation, security, and institutional integrity.",
      },
    ],
  },
  bn: {
    badge: "NEXSOLIA সম্পর্কে — ইন্টেলিজেন্ট অটোমেশন",
    h1a: "চাহিদা অনুযায়ী ডিজাইনকৃত",
    h1b: "পূর্ণাঙ্গ সলিউশন-ভিত্তিক কোম্পানি",
    desc: "NEXSOLIA (Nexus Solution for Intelligent Automation) বাংলাদেশের একটি পূর্ণাঙ্গ সলিউশন-ভিত্তিক অটোমেশন কোম্পানি। আমরা গ্রাহকের প্রয়োজন অনুযায়ী স্মার্ট হোম সলিউশন, স্মার্ট অফিস অটোমেশন, বিল্ডিং ম্যানেজমেন্ট সিস্টেম (BMS), সেন্ট্রাল VRF/KNX কন্ট্রোল এবং কাস্টম ইন্ডাস্ট্রিয়াল IoT ডিজাইন ও বাস্তবায়ন করি।",
    ctaAdvisors: "আমাদের অ্যাডভাইজরি বোর্ড",
    ctaContact: "ফ্রি কনসালটেশন বুক করুন",
    cardHeader: "নেক্সসোলিয়া ইঞ্জিনিয়ারিং স্ট্যান্ডার্ড",
    cardLocation: "মিরপুর ডিওএইচএস, ঢাকা · সারা বাংলাদেশে সার্ভিস",
    stats: [
      { val: "কাস্টম", label: "চাহিদা অনুযায়ী ডিজাইন", icon: "cpu" },
      { val: "৳০ / মাস", label: "কোনো মাসিক সাবস্ক্রিপশন নেই", icon: "zap" },
      { val: "৩ বছর", label: "রিপ্লেসমেন্ট ওয়ারেন্টি", icon: "award" },
      { val: "১০০%", label: "রেট্রোফিট, KNX ও BMS প্রস্তুত", icon: "layers" },
    ],
    pillarsKicker: "আমাদের ভিত্তি",
    pillarsTitle: "ইঞ্জিনিয়ারিং দক্ষতা ও আন্তর্জাতিক মানের পরিচালনা",
    pillars: [
      {
        num: "01",
        title: "আমাদের ভিশন",
        desc: "বাংলাদেশে আধুনিক স্মার্ট লিভিং ও এন্টারপ্রাইজ অটোমেশনের নতুন মানদণ্ড স্থাপন করা — যেখানে নান্দনিকতা, আইপিএস সাপোর্ট এবং মাসিক ফ্রি-ছাড়া নির্ভরযোগ্য সিস্টেম একসাথে কাজ করে।",
      },
      {
        num: "02",
        title: "আমাদের মিশন",
        desc: "প্রতিটি গ্রাহকের ফ্লোর প্ল্যান, প্রয়োজন এবং বাজেট অনুযায়ী কাস্টম স্মার্ট হোম, স্মার্ট অফিস, বিল্ডিং ম্যানেজমেন্ট (BMS) এবং ইন্ডাস্ট্রিয়াল IoT সলিউশন তৈরি ও বাস্তবায়ন করা।",
      },
      {
        num: "03",
        title: "অ্যাডভাইজরি ও মাননিয়ন্ত্রণ",
        desc: "দেশের বরেণ্য শিক্ষাবিদ ও আন্তর্জাতিক প্রযুক্তি উপদেষ্টাদের দিকনির্দেশনায় নেক্সসোলিয়া গবেষণা-নির্ভর উদ্ভাবন, সর্বোচ্চ নিরাপত্তা এবং প্রাতিষ্ঠানিক স্বচ্ছতা নিশ্চিত করে।",
      },
    ],
  },
};

function StatIcon({ type }: { type: string }) {
  const cls = "w-4 h-4 text-[#58C4FF]";
  if (type === "cpu") return <Cpu className={cls} />;
  if (type === "zap") return <Zap className={cls} />;
  if (type === "award") return <Award className={cls} />;
  return <Layers className={cls} />;
}

export default function AboutPage() {
  const { lang } = useLanguage();
  const t = ABOUT_PAGE_I18N[lang];

  const pillarIcons = [
    <Compass key="v" className="w-5 h-5 text-[#0877E8]" />,
    <Target key="m" className="w-5 h-5 text-[#0877E8]" />,
    <ShieldCheck key="g" className="w-5 h-5 text-[#0877E8]" />,
  ];

  return (
    <div className="w-full bg-[#F6FAFF]">
      {/* ======================== EXECUTIVE ARCHITECTURAL HERO ======================== */}
      <section className="relative bg-[#06152B] text-white pb-20 md:pb-24 px-5 sm:px-8 overflow-hidden">
        {/* Background imagery + architectural grid + ambient light */}
        <div
          className="absolute inset-0 opacity-20 bg-cover bg-center scale-105"
          style={{
            backgroundImage: "url('/media/aura/aura-hero-optimized.webp')",
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-br from-[#06152B] via-[#071D3A]/95 to-[#0A2B56]/85" />
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.06]"
          style={{
            backgroundImage:
              "radial-gradient(rgba(255,255,255,0.8) 1px, transparent 1px)",
            backgroundSize: "28px 28px",
          }}
        />
        <div className="pointer-events-none absolute -top-32 right-0 w-[520px] h-[520px] rounded-full bg-[#0877E8]/25 blur-[130px]" />
        <div className="pointer-events-none absolute bottom-0 left-1/4 w-[380px] h-[380px] rounded-full bg-[#02A5F2]/15 blur-[120px]" />

        <div className="relative z-10 max-w-[1220px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Content */}
          <div className="lg:col-span-7">
            <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-[11px] font-extrabold uppercase tracking-[0.16em] bg-[#0877E8]/15 text-[#58C4FF] border border-[#02A5F2]/30 backdrop-blur-md mb-5">
              <Sparkles className="w-3.5 h-3.5 text-[#F5C469]" />
              {t.badge}
            </span>

            <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-[52px] font-black tracking-tight leading-[1.1] text-white">
              {t.h1a}{" "}
              <span className="bg-gradient-to-r from-[#58C4FF] via-[#02A5F2] to-[#38BDF8] bg-clip-text text-transparent">
                {t.h1b}
              </span>
            </h1>

            <p className="mt-5 text-slate-300/90 max-w-2xl text-sm sm:text-base leading-relaxed">
              {t.desc}
            </p>

            {/* Hero Actions */}
            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <a
                href="#advisory-board"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full text-xs sm:text-sm font-extrabold text-white bg-gradient-to-r from-[#0877E8] to-[#02A5F2] shadow-[0_12px_30px_rgba(8,119,232,0.38)] hover:shadow-[0_16px_38px_rgba(2,165,242,0.5)] hover:-translate-y-0.5 transition-all"
              >
                <span>{t.ctaAdvisors}</span>
                <ArrowRight className="w-4 h-4" />
              </a>
              <Link
                href="/contact"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full text-xs sm:text-sm font-bold text-white bg-white/[0.07] hover:bg-white/[0.14] border border-white/15 backdrop-blur-md transition-all"
              >
                {t.ctaContact}
              </Link>
            </div>
          </div>

          {/* Right Floating Glass Stats Card */}
          <div className="lg:col-span-5">
            <div className="rounded-[28px] bg-white/[0.06] border border-white/15 backdrop-blur-xl p-6 sm:p-7 shadow-[0_24px_70px_rgba(0,0,0,0.4)]">
              <div className="flex items-center justify-between mb-5 pb-4 border-b border-white/10">
                <span className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#7DD3FC]">
                  {t.cardHeader}
                </span>
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 shadow-[0_0_12px_rgba(52,211,153,0.9)]" />
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                {t.stats.map((st) => (
                  <div
                    key={st.label}
                    className="rounded-2xl bg-[#051428]/70 border border-white/10 p-4 hover:border-[#02A5F2]/40 transition-colors"
                  >
                    <div className="w-8 h-8 rounded-xl bg-[#0877E8]/15 border border-[#02A5F2]/25 flex items-center justify-center mb-3">
                      <StatIcon type={st.icon} />
                    </div>
                    <div className="text-2xl sm:text-[26px] font-black text-white tracking-tight">
                      {st.val}
                    </div>
                    <div className="text-[11px] font-semibold text-slate-300/85 mt-1 leading-snug">
                      {st.label}
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-5 pt-4 border-t border-white/10 flex items-center gap-2 text-xs text-slate-300/85">
                <MapPin className="w-4 h-4 text-[#02A5F2] shrink-0" />
                <span>{t.cardLocation}</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ======================== VISION, MISSION & GOVERNANCE STRIP ======================== */}
      <section className="relative py-16 md:py-20 px-5 sm:px-8 bg-[#F6FAFF]">
        <div className="max-w-[1220px] mx-auto">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
            <div>
              <span className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#0877E8]">
                {t.pillarsKicker}
              </span>
              <h2 className="mt-1.5 text-2xl sm:text-3xl font-extrabold text-[#071D3A] tracking-tight">
                {t.pillarsTitle}
              </h2>
            </div>
            <div className="h-1 w-20 rounded-full bg-gradient-to-r from-[#0877E8] to-[#02A5F2] hidden md:block mb-2" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {t.pillars.map((item, idx) => (
              <div
                key={item.num}
                className="group relative rounded-[24px] bg-white border border-[#DCE8F5] p-7 shadow-[0_8px_28px_rgba(7,29,58,0.05)] hover:shadow-[0_18px_46px_rgba(8,119,232,0.12)] hover:border-[#0877E8]/40 transition-all duration-300 hover:-translate-y-1 flex flex-col"
              >
                <div className="flex items-center justify-between mb-5">
                  <div className="w-11 h-11 rounded-2xl bg-[#EEF6FF] border border-[#D4E6FA] flex items-center justify-center group-hover:scale-105 transition-transform">
                    {pillarIcons[idx]}
                  </div>
                  <span className="text-3xl font-black text-[#E5EFFA] group-hover:text-[#0877E8]/20 transition-colors select-none">
                    {item.num}
                  </span>
                </div>
                <h3 className="text-lg font-extrabold text-[#071D3A] mb-2.5">
                  {item.title}
                </h3>
                <p className="text-sm text-[#4B5E75] leading-relaxed">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ======================== EXECUTIVE ADVISORY BOARD (CARDS + MODAL) ======================== */}
      <AdvisoryBoardSection />

      {/* ======================== MAIN ABOUT SECTION WITH 3D CUTAWAY ======================== */}
      <AboutAuraSection />

      {/* ======================== 7-STEP ENGINEERING WORKFLOW ======================== */}
      <FlowSection />

      {/* ======================== SECTORS ======================== */}
      <SectorsSection />

      {/* ======================== GLOBAL BRANDS MARQUEE ======================== */}
      <PartnersSection />

      {/* ======================== FINAL CTA ======================== */}
      <FinalCtaSection />
    </div>
  );
}
