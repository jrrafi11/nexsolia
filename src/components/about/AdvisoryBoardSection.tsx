"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  X,
  Award,
  GraduationCap,
  Briefcase,
  Globe,
  Sparkles,
  ArrowRight,
  CheckCircle2,
  Cpu,
  ShieldCheck,
  BookOpen,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";

export interface AdvisorSection {
  title: string;
  icon: "briefcase" | "graduation" | "globe" | "cpu" | "book";
  bullets: { label?: string; text: string }[];
}

export interface AdvisorProfile {
  id: string;
  name: string;
  suffix?: string;
  role: string;
  tierBadge: string;
  accentTheme: "gold" | "cyan";
  image: string;
  shortBio: string;
  cardHighlights: string[];
  stats: { value: string; label: string }[];
  introParagraphs: string[];
  sections: AdvisorSection[];
  nexsoliaRoleTitle: string;
  nexsoliaRoleText: string;
}

const ADVISORS: AdvisorProfile[] = [
  {
    id: "prof-dr-mesbahuddin-ahmed",
    name: "Prof. Dr. Mesbahuddin Ahmed",
    role: "Chief Advisor, Nexsolia",
    tierBadge: "Chief Advisor",
    accentTheme: "gold",
    image: "/uploads/team/prof-dr-mesbahuddin-ahmed.webp",
    shortBio:
      "Eminent physicist, distinguished academic leader, and strategic visionary with over five decades of exemplary contribution to higher education, scientific research, and institutional policy.",
    cardHighlights: [
      "Former Chairman, BAC",
      "Former VC, Jagannath Univ.",
      "Ph.D., Univ. of Canterbury, UK",
    ],
    stats: [
      { value: "50+ Yrs", label: "Academic & Policy Leadership" },
      { value: "60+", label: "Research Publications" },
      { value: "2x VC", label: "University Leadership" },
    ],
    introParagraphs: [
      "Prof. Dr. Mesbahuddin Ahmed is an eminent physicist, distinguished academic leader, and strategic visionary. With over five decades of exemplary contribution to higher education, scientific research, and institutional policy, he serves as the Chief Advisor to Nexsolia, guiding the company’s strategic trajectory, governance, and quality assurance framework.",
    ],
    sections: [
      {
        title: "Executive Summary & Key Positions",
        icon: "briefcase",
        bullets: [
          { text: "Former Chairman, Bangladesh Accreditation Council (BAC)" },
          { text: "Former Vice Chancellor, Jagannath University, Dhaka" },
          { text: "Former Vice Chancellor, German University Bangladesh" },
          { text: "Former Dean, Faculty of Science, University of Dhaka" },
          { text: "Former Provost, Kabi Jasimuddin Hall, University of Dhaka" },
          { text: "Former Member, Senate, University of Dhaka" },
        ],
      },
      {
        title: "Academic & Research Credentials",
        icon: "graduation",
        bullets: [
          { text: "Ph.D. in Theoretical Physics, University of Canterbury, UK" },
          {
            text: "M.Sc. (First Class, Thesis Group) & B.Sc. (Hons in Physics, First Class), University of Dhaka",
          },
          {
            label: "Research Leadership",
            text: "Recognized internationally for pioneering work in condensed matter physics, including dilute magnetic alloys, superconductors with magnetic impurities, spin glasses, and the electronic structure of binary and ternary alloys.",
          },
          {
            label: "Publications & Mentorship",
            text: "Authored over 60 research papers in top-tier national and international journals; guided 15+ M.Sc. thesis research projects and supervised multiple Ph.D. scholars.",
          },
        ],
      },
      {
        title: "Fellowships & International Recognition",
        icon: "globe",
        bullets: [
          { text: "Fellow, Bangladesh Academy of Sciences (BAS)" },
          { text: "Fellow, Bangladesh Physical Society" },
          { text: "Member, American Physical Society, USA" },
          {
            text: "Post-Doctoral Fellow, Nuffield Foundation, University of Manchester, UK",
          },
          {
            text: "Commonwealth Academic Staff Fellow, University of Cambridge, UK",
          },
          {
            text: "Visiting Professor, University of Cambridge and University of Canterbury, UK",
          },
          {
            text: "Senior Associate, International Centre for Theoretical Physics (ICTP), Trieste, Italy",
          },
        ],
      },
    ],
    nexsoliaRoleTitle: "Role at Nexsolia",
    nexsoliaRoleText:
      "As Chief Advisor, Prof. Dr. Mesbahuddin Ahmed provides high-level executive oversight, ensuring that Nexsolia upholds global standards of excellence, institutional integrity, research-driven innovation, and strategic scalability across all its initiatives.",
  },
  {
    id: "rashed-kamal",
    name: "Rashed Kamal",
    suffix: "CMC®",
    role: "Chief Technology Advisor, Automation & Software",
    tierBadge: "Chief Technology Advisor",
    accentTheme: "cyan",
    image: "/uploads/team/rashed-kamal.webp",
    shortBio:
      "International consultant and technology entrepreneur with more than 25 years of experience in software development, business process automation, and AI-enabled business transformation.",
    cardHighlights: [
      "25+ Years Tech Leadership",
      "UN / WTO ITC Consultant",
      "CMC® (ICMCI, Zurich)",
    ],
    stats: [
      { value: "25+ Yrs", label: "Software & Automation" },
      { value: "5,000+", label: "Databiz Customers" },
      { value: "150+", label: "IT Firms Coached Globally" },
    ],
    introParagraphs: [
      "Rashed Kamal is an international consultant and technology entrepreneur with more than 25 years of experience in software development, business process automation, and AI-enabled business transformation. He is the founder and CEO of Databiz Software, which serves over 5,000 customers and has built two successful cloud ERP platforms, and he has led the design of more than 100 business software solutions.",
      "As an International Consultant appointed by the International Trade Centre (ITC), Geneva, a joint agency of the UN and WTO, he has coached 150+ IT companies across Ethiopia, Kenya, Uganda, Ghana, and Bangladesh. He is a Certified Management Consultant (ICMCI, Zurich) and holds a BBA from IBA and a Master's in IT from the University of Dhaka.",
    ],
    sections: [
      {
        title: "Entrepreneurship & Software Architecture",
        icon: "cpu",
        bullets: [
          {
            label: "Founder & CEO, Databiz Software",
            text: "Serving over 5,000 customers with enterprise-grade digital transformation systems.",
          },
          {
            label: "Cloud ERP Innovation",
            text: "Architected and scaled two successful cloud ERP platforms.",
          },
          {
            label: "Solution Design",
            text: "Led the design and delivery of more than 100 business software solutions across industries.",
          },
          {
            label: "Core Domains",
            text: "25+ years in software development, business process automation, and AI-enabled business transformation.",
          },
        ],
      },
      {
        title: "Global Consulting & Credentials",
        icon: "globe",
        bullets: [
          {
            label: "UN / WTO International Consultant",
            text: "Appointed by the International Trade Centre (ITC), Geneva — a joint agency of the United Nations and World Trade Organization.",
          },
          {
            label: "Cross-Continental Mentorship",
            text: "Coached 150+ IT companies across Ethiopia, Kenya, Uganda, Ghana, and Bangladesh.",
          },
          {
            label: "Certified Management Consultant (CMC®)",
            text: "Internationally certified by the International Council of Management Consulting Institutes (ICMCI, Zurich).",
          },
          {
            label: "Academic Foundation",
            text: "BBA from the Institute of Business Administration (IBA) and Master's in Information Technology (IT) from the University of Dhaka.",
          },
        ],
      },
    ],
    nexsoliaRoleTitle: "Role at Nexsolia",
    nexsoliaRoleText:
      "At Nexsolia, Rashed guides technology direction, automation strategy, and software architecture, bringing proven expertise in system design, project management, and AI integration.",
  },
];

function SectionIcon({ type }: { type: AdvisorSection["icon"] }) {
  const cls = "w-4 h-4";
  switch (type) {
    case "briefcase":
      return <Briefcase className={cls} />;
    case "graduation":
      return <GraduationCap className={cls} />;
    case "globe":
      return <Globe className={cls} />;
    case "cpu":
      return <Cpu className={cls} />;
    case "book":
      return <BookOpen className={cls} />;
  }
}

export default function AdvisoryBoardSection() {
  const { lang } = useLanguage();
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const scrollBodyRef = useRef<HTMLDivElement | null>(null);

  const activeAdvisor = activeIndex !== null ? ADVISORS[activeIndex] : null;

  const closeModal = useCallback(() => {
    setActiveIndex(null);
  }, []);

  const showPrev = useCallback(() => {
    setActiveIndex((prev) =>
      prev === null ? null : (prev - 1 + ADVISORS.length) % ADVISORS.length
    );
  }, []);

  const showNext = useCallback(() => {
    setActiveIndex((prev) =>
      prev === null ? null : (prev + 1) % ADVISORS.length
    );
  }, []);

  // Reset modal scroll to top when switching advisors
  useEffect(() => {
    if (activeIndex !== null && scrollBodyRef.current) {
      scrollBodyRef.current.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, [activeIndex]);

  // Lock body scroll & listen for Escape / Left / Right arrows when modal is open
  useEffect(() => {
    if (activeIndex === null) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeModal();
      if (e.key === "ArrowRight") showNext();
      if (e.key === "ArrowLeft") showPrev();
    };

    window.addEventListener("keydown", handleKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKey);
    };
  }, [activeIndex, closeModal, showNext, showPrev]);

  return (
    <section
      id="advisory-board"
      className="relative py-20 md:py-28 px-5 sm:px-8 overflow-hidden bg-gradient-to-b from-[#06152B] via-[#071D3A] to-[#0A2548] text-white"
    >
      {/* Subtle architectural background glows & grid */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(255,255,255,0.4) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.4) 1px, transparent 1px)",
          backgroundSize: "56px 56px",
        }}
      />
      <div className="pointer-events-none absolute -top-24 left-1/4 w-[480px] h-[480px] rounded-full bg-[#0877E8]/20 blur-[130px]" />
      <div className="pointer-events-none absolute -bottom-24 right-1/4 w-[420px] h-[420px] rounded-full bg-[#D4A44C]/12 blur-[130px]" />

      <div className="relative z-10 max-w-[1160px] mx-auto">
        {/* Section Heading */}
        <div className="text-center max-w-2xl mx-auto mb-14 md:mb-16">
          <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-[11px] font-extrabold uppercase tracking-[0.18em] bg-white/[0.06] text-[#58C4FF] border border-white/15 backdrop-blur-md mb-4">
            <Award className="w-3.5 h-3.5 text-[#F5C469]" />
            {lang === "bn"
              ? "নেক্সসোলিয়া অ্যাডভাইজরি বোর্ড"
              : "Executive Advisory Board"}
          </span>

          <h2 className="text-3xl sm:text-4xl md:text-[42px] font-extrabold tracking-tight leading-[1.15] text-white">
            {lang === "bn" ? (
              <>
                দূরদর্শী নেতৃত্ব ও{" "}
                <span className="bg-gradient-to-r from-[#58C4FF] via-[#02A5F2] to-[#F5C469] bg-clip-text text-transparent">
                  বিশেষজ্ঞ পরামর্শদাতা
                </span>
              </>
            ) : (
              <>
                Guided by{" "}
                <span className="bg-gradient-to-r from-[#58C4FF] via-[#02A5F2] to-[#F5C469] bg-clip-text text-transparent">
                  Visionary Leadership
                </span>
              </>
            )}
          </h2>

          <p className="mt-4 text-sm sm:text-base text-slate-300/85 leading-relaxed">
            {lang === "bn"
              ? "আন্তর্জাতিক মানের গবেষণা, কৌশলগত পরিচালনা এবং এআই-ভিত্তিক সফটওয়্যার ও অটোমেশন উদ্ভাবনে আমাদের উপদেষ্টা পর্ষদ নেক্সসোলিয়াকে দিকনির্দেশনা প্রদান করছেন।"
              : "Distinguished academic leaders and global technology pioneers guiding Nexsolia’s institutional governance, research-driven innovation, and intelligent automation architecture."}
          </p>
        </div>

        {/* Advisor Cards Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-stretch">
          {ADVISORS.map((advisor, idx) => {
            const isGold = advisor.accentTheme === "gold";
            return (
              <article
                key={advisor.id}
                onClick={() => setActiveIndex(idx)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setActiveIndex(idx);
                  }
                }}
                aria-label={`View full profile of ${advisor.name}`}
                className="group relative flex flex-col rounded-[28px] bg-gradient-to-b from-white/[0.08] to-white/[0.03] border border-white/12 hover:border-[#02A5F2]/60 shadow-[0_24px_60px_rgba(0,0,0,0.35)] hover:shadow-[0_30px_80px_rgba(8,119,232,0.28)] backdrop-blur-xl overflow-hidden transition-all duration-300 hover:-translate-y-1.5 cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#02A5F2]"
              >
                {/* Top Accent Line */}
                <div
                  className={`h-1 w-full ${
                    isGold
                      ? "bg-gradient-to-r from-[#D4A44C] via-[#F5C469] to-[#02A5F2]"
                      : "bg-gradient-to-r from-[#0877E8] via-[#02A5F2] to-[#58C4FF]"
                  }`}
                />

                {/* Card Interior */}
                <div className="p-6 sm:p-8 flex flex-col flex-1">
                  {/* Top Row: Portrait + Identity */}
                  <div className="flex flex-col sm:flex-row gap-6 items-center sm:items-start">
                    {/* Framed Executive Portrait */}
                    <div className="relative shrink-0 w-44 sm:w-40 md:w-44 aspect-[4/5] rounded-2xl overflow-hidden ring-1 ring-white/20 shadow-[0_14px_34px_rgba(0,0,0,0.45)] bg-[#0A2548]">
                      <img
                        src={advisor.image}
                        alt={advisor.name}
                        className="w-full h-full object-cover object-top transition-transform duration-500 ease-out group-hover:scale-105"
                      />
                      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#071D3A]/60 via-transparent to-transparent" />
                    </div>

                    {/* Name, Role, Mini Stats */}
                    <div className="flex-1 text-center sm:text-left">
                      <span
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-[0.14em] mb-3 ${
                          isGold
                            ? "bg-[#F5C469]/15 text-[#F5C469] border border-[#F5C469]/35"
                            : "bg-[#02A5F2]/15 text-[#58C4FF] border border-[#02A5F2]/35"
                        }`}
                      >
                        <Sparkles className="w-3 h-3" />
                        {advisor.tierBadge}
                      </span>

                      <h3 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight leading-snug">
                        {advisor.name}
                        {advisor.suffix && (
                          <span className="ml-1.5 text-sm font-bold text-[#58C4FF] align-baseline">
                            {advisor.suffix}
                          </span>
                        )}
                      </h3>

                      <p className="mt-1.5 text-xs sm:text-[13px] font-semibold text-[#7DD3FC] leading-snug">
                        {advisor.role}
                      </p>

                      {/* Mini Credential Highlights */}
                      <div className="mt-4 flex flex-wrap justify-center sm:justify-start gap-1.5">
                        {advisor.cardHighlights.map((tag) => (
                          <span
                            key={tag}
                            className="inline-flex items-center px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-white/[0.06] text-slate-200 border border-white/10"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Summary Excerpt */}
                  <p className="mt-6 text-sm text-slate-300/90 leading-relaxed line-clamp-3">
                    {advisor.shortBio}
                  </p>

                  {/* 3 Metric Boxes */}
                  <div className="mt-6 mb-6 grid grid-cols-3 gap-2.5">
                    {advisor.stats.map((st) => (
                      <div
                        key={st.label}
                        className="rounded-xl bg-[#051326]/70 border border-white/10 px-3 py-2.5 text-center"
                      >
                        <div
                          className={`text-base sm:text-lg font-black ${
                            isGold ? "text-[#F5C469]" : "text-[#58C4FF]"
                          }`}
                        >
                          {st.value}
                        </div>
                        <div className="text-[10px] font-semibold text-slate-400 leading-tight mt-0.5">
                          {st.label}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Footer Action Bar */}
                  <div className="mt-auto pt-5 flex items-center justify-between gap-3 border-t border-white/10">
                    <span className="hidden sm:inline text-xs font-medium text-slate-400">
                      {lang === "bn"
                        ? "সম্পূর্ণ প্রোফাইল ও অভিজ্ঞতা দেখুন"
                        : "Credentials, achievements & role"}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveIndex(idx);
                      }}
                      className={`w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 sm:px-4 sm:py-2 rounded-full text-xs font-extrabold transition-all cursor-pointer ${
                        isGold
                          ? "bg-gradient-to-r from-[#D4A44C] to-[#F5C469] text-[#071D3A] shadow-[0_8px_22px_rgba(245,196,105,0.28)] group-hover:shadow-[0_10px_28px_rgba(245,196,105,0.45)]"
                          : "bg-gradient-to-r from-[#0877E8] to-[#02A5F2] text-white shadow-[0_8px_22px_rgba(8,119,232,0.35)] group-hover:shadow-[0_10px_28px_rgba(2,165,242,0.5)]"
                      }`}
                    >
                      <span>
                        {lang === "bn" ? "বিস্তারিত দেখুন" : "View Full Profile"}
                      </span>
                      <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      {/* ======================== FULL PROFILE POPUP MODAL (MOBILE BOTTOM-SHEET + DESKTOP EXECUTIVE MODAL) ======================== */}
      {activeAdvisor && (
        <div
          className="fixed inset-0 z-[99999] flex items-end md:items-center justify-center p-0 md:p-6 bg-[#030B17]/80 backdrop-blur-md animate-in fade-in duration-200"
          role="dialog"
          aria-modal="true"
          aria-labelledby="advisor-modal-title"
          onClick={closeModal}
        >
          <div
            className="relative w-full md:max-w-5xl h-[92dvh] md:h-auto md:max-h-[88vh] rounded-t-[26px] md:rounded-[28px] bg-[#F8FBFF] text-[#071D3A] shadow-[0_-12px_60px_rgba(0,0,0,0.55)] md:shadow-[0_32px_100px_rgba(0,0,0,0.65)] overflow-hidden flex flex-col md:flex-row border-t md:border border-white/15"
            onClick={(e) => e.stopPropagation()}
          >
            {/* DESKTOP Floating Close Button */}
            <button
              type="button"
              onClick={closeModal}
              aria-label="Close advisor profile modal"
              className="hidden md:flex absolute top-4 right-4 z-30 w-10 h-10 rounded-full bg-[#071D3A]/90 hover:bg-[#0877E8] text-white items-center justify-center shadow-lg transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            {/* MOBILE Sticky Compact Top Bar (Sheet Handle + Badge + Close) */}
            <div className="md:hidden shrink-0 bg-[#06162D] text-white px-4 pt-2.5 pb-3 border-b border-white/10">
              <div className="w-10 h-1 rounded-full bg-white/25 mx-auto mb-2.5" />
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-[0.13em] shrink-0 ${
                      activeAdvisor.accentTheme === "gold"
                        ? "bg-[#F5C469]/15 text-[#F5C469] border border-[#F5C469]/35"
                        : "bg-[#02A5F2]/15 text-[#58C4FF] border border-[#02A5F2]/35"
                    }`}
                  >
                    <Sparkles className="w-3 h-3" />
                    {activeAdvisor.tierBadge}
                  </span>
                  <span className="text-[11px] font-bold text-slate-400">
                    {(activeIndex ?? 0) + 1}/{ADVISORS.length}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={closeModal}
                  aria-label="Close advisor profile modal"
                  className="w-9 h-9 rounded-full bg-white/10 active:bg-[#0877E8] text-white flex items-center justify-center border border-white/15 shrink-0 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* DESKTOP LEFT COLUMN: Executive Portrait & Quick Facts (Dark Navy) */}
            <div className="hidden md:flex md:w-[330px] lg:w-[350px] shrink-0 bg-gradient-to-b from-[#071D3A] via-[#092344] to-[#051428] text-white p-7 flex-col items-start text-left border-r border-slate-800/80 overflow-y-auto">
              {/* Portrait */}
              <div className="relative w-full aspect-[4/5] rounded-2xl overflow-hidden ring-2 ring-white/15 shadow-[0_18px_45px_rgba(0,0,0,0.5)] bg-[#0A2548]">
                <img
                  src={activeAdvisor.image}
                  alt={activeAdvisor.name}
                  className="w-full h-full object-cover object-top"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#071D3A]/55 via-transparent to-transparent" />
              </div>

              {/* Badge & Identity */}
              <div className="mt-5 w-full">
                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-[0.15em] ${
                    activeAdvisor.accentTheme === "gold"
                      ? "bg-[#F5C469]/15 text-[#F5C469] border border-[#F5C469]/35"
                      : "bg-[#02A5F2]/15 text-[#58C4FF] border border-[#02A5F2]/35"
                  }`}
                >
                  <Sparkles className="w-3 h-3" />
                  {activeAdvisor.tierBadge}
                </span>

                <h3
                  id="advisor-modal-title"
                  className="mt-3 text-2xl font-extrabold text-white leading-tight"
                >
                  {activeAdvisor.name}
                  {activeAdvisor.suffix && (
                    <span className="ml-1.5 text-sm font-bold text-[#58C4FF]">
                      {activeAdvisor.suffix}
                    </span>
                  )}
                </h3>
                <p className="mt-1 text-xs font-semibold text-[#7DD3FC]">
                  {activeAdvisor.role}
                </p>
              </div>

              {/* Impact Stats */}
              <div className="mt-5 w-full space-y-2">
                {activeAdvisor.stats.map((st) => (
                  <div
                    key={st.label}
                    className="rounded-xl bg-white/[0.06] border border-white/10 px-3.5 py-2.5 flex items-center justify-between gap-2"
                  >
                    <span
                      className={`text-base font-black ${
                        activeAdvisor.accentTheme === "gold"
                          ? "text-[#F5C469]"
                          : "text-[#58C4FF]"
                      }`}
                    >
                      {st.value}
                    </span>
                    <span className="text-[11px] font-medium text-slate-300 text-right">
                      {st.label}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* UNIFIED SCROLLABLE BODY (Mobile scrolls hero + bio together seamlessly; Desktop scrolls bio column) */}
            <div className="flex-1 flex flex-col min-h-0 bg-[#F8FBFF]">
              <div
                ref={scrollBodyRef}
                className="flex-1 overflow-y-auto overscroll-contain"
                style={{ WebkitOverflowScrolling: "touch" }}
              >
                {/* MOBILE-ONLY COMPACT HERO BANNER (Scrolls naturally with content!) */}
                <div className="md:hidden bg-gradient-to-b from-[#071D3A] via-[#0A2548] to-[#0D2E59] text-white px-4 pt-4 pb-5">
                  <div className="flex items-center gap-4">
                    <div className="relative w-[92px] h-[112px] shrink-0 rounded-2xl overflow-hidden ring-2 ring-white/20 shadow-[0_10px_28px_rgba(0,0,0,0.45)] bg-[#0A2548]">
                      <img
                        src={activeAdvisor.image}
                        alt={activeAdvisor.name}
                        className="w-full h-full object-cover object-top"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="text-lg font-extrabold text-white leading-snug">
                        {activeAdvisor.name}
                        {activeAdvisor.suffix && (
                          <span className="ml-1.5 text-xs font-bold text-[#58C4FF]">
                            {activeAdvisor.suffix}
                          </span>
                        )}
                      </h3>
                      <p className="mt-1 text-xs font-semibold text-[#7DD3FC] leading-snug">
                        {activeAdvisor.role}
                      </p>
                      <div className="mt-2.5 flex flex-wrap gap-1">
                        {activeAdvisor.cardHighlights.slice(0, 2).map((tag) => (
                          <span
                            key={tag}
                            className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-semibold bg-white/10 text-slate-200 border border-white/10"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Mobile 3-Column Metrics Strip */}
                  <div className="mt-4 grid grid-cols-3 gap-2">
                    {activeAdvisor.stats.map((st) => (
                      <div
                        key={st.label}
                        className="rounded-xl bg-[#051326]/70 border border-white/10 px-2 py-2 text-center"
                      >
                        <div
                          className={`text-sm font-black ${
                            activeAdvisor.accentTheme === "gold"
                              ? "text-[#F5C469]"
                              : "text-[#58C4FF]"
                          }`}
                        >
                          {st.value}
                        </div>
                        <div className="text-[10px] font-medium text-slate-300/90 leading-tight mt-0.5">
                          {st.label}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* DETAILED BIOGRAPHY CONTENT */}
                <div className="p-4 sm:p-6 md:p-8 md:pr-14 space-y-5 md:space-y-6">
                  {/* Intro Overview */}
                  <div className="rounded-2xl bg-white md:bg-transparent border border-[#DCE8F5] md:border-0 p-4 sm:p-5 md:p-0 shadow-[0_2px_12px_rgba(7,29,58,0.04)] md:shadow-none">
                    <div className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#0877E8] mb-2">
                      {lang === "bn" ? "সংক্ষিপ্ত পরিচিতি" : "Executive Overview"}
                    </div>
                    <div className="space-y-3 text-[14px] sm:text-[15px] text-[#2B3D52] leading-[1.68]">
                      {activeAdvisor.introParagraphs.map((para, i) => (
                        <p key={i}>{para}</p>
                      ))}
                    </div>
                  </div>

                  {/* Detailed Sections */}
                  {activeAdvisor.sections.map((sec) => (
                    <div
                      key={sec.title}
                      className="rounded-2xl bg-white border border-[#DCE8F5] p-4 sm:p-6 shadow-[0_4px_18px_rgba(7,29,58,0.04)]"
                    >
                      <div className="flex items-center gap-2.5 mb-3.5 pb-3 border-b border-[#EDF3FA]">
                        <span className="w-8 h-8 rounded-xl bg-[#0877E8]/10 text-[#0877E8] flex items-center justify-center shrink-0">
                          <SectionIcon type={sec.icon} />
                        </span>
                        <h4 className="text-[15px] sm:text-base font-extrabold text-[#071D3A] leading-snug">
                          {sec.title}
                        </h4>
                      </div>

                      <ul className="space-y-2.5">
                        {sec.bullets.map((b, i) => (
                          <li
                            key={i}
                            className="flex items-start gap-2.5 text-[13.5px] sm:text-sm text-[#334860] leading-[1.62]"
                          >
                            <CheckCircle2 className="w-4 h-4 text-[#0877E8] shrink-0 mt-0.5" />
                            <span>
                              {b.label && (
                                <strong className="font-bold text-[#071D3A]">
                                  {b.label}:{" "}
                                </strong>
                              )}
                              {b.text}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}

                  {/* Role at Nexsolia Highlight Box */}
                  <div className="rounded-2xl bg-gradient-to-br from-[#071D3A] to-[#0E315E] text-white p-5 sm:p-6 shadow-[0_14px_34px_rgba(7,29,58,0.18)] border border-[#0877E8]/30">
                    <div className="flex items-center gap-2.5 mb-2.5">
                      <span className="w-8 h-8 rounded-xl bg-[#02A5F2]/20 text-[#58C4FF] flex items-center justify-center shrink-0">
                        <ShieldCheck className="w-4 h-4" />
                      </span>
                      <h4 className="text-[15px] sm:text-base font-extrabold text-white">
                        {activeAdvisor.nexsoliaRoleTitle}
                      </h4>
                    </div>
                    <p className="text-[13.5px] sm:text-sm text-slate-200/95 leading-[1.68]">
                      {activeAdvisor.nexsoliaRoleText}
                    </p>
                  </div>
                </div>
              </div>

              {/* Sticky Modal Bottom Action Bar (Safe-area aware on mobile) */}
              <div className="shrink-0 px-4 sm:px-6 pt-3 pb-[max(0.875rem,env(safe-area-inset-bottom))] md:py-4 bg-white/95 backdrop-blur-md border-t border-[#DCE8F5] flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={showPrev}
                    className="inline-flex items-center gap-1 px-3 sm:px-3.5 py-2.5 sm:py-2 rounded-xl text-xs font-bold text-[#071D3A] bg-[#F4F8FC] hover:bg-[#E6F0FA] active:bg-[#DCE8F5] border border-[#DCE8F5] transition cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    <span className="hidden sm:inline">Previous Advisor</span>
                    <span className="sm:hidden">Prev</span>
                  </button>
                  <button
                    type="button"
                    onClick={showNext}
                    className="inline-flex items-center gap-1 px-3 sm:px-3.5 py-2.5 sm:py-2 rounded-xl text-xs font-bold text-[#071D3A] bg-[#F4F8FC] hover:bg-[#E6F0FA] active:bg-[#DCE8F5] border border-[#DCE8F5] transition cursor-pointer"
                  >
                    <span className="hidden sm:inline">Next Advisor</span>
                    <span className="sm:hidden">Next</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>

                <span className="hidden md:inline text-[11px] font-bold text-[#5B6B7D]">
                  {(activeIndex ?? 0) + 1} / {ADVISORS.length}
                </span>

                <button
                  type="button"
                  onClick={closeModal}
                  className="px-5 py-2.5 sm:py-2 rounded-xl text-xs font-extrabold text-white bg-[#071D3A] hover:bg-[#0877E8] active:bg-[#075DB8] transition cursor-pointer"
                >
                  {lang === "bn" ? "বন্ধ করুন" : "Close"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
