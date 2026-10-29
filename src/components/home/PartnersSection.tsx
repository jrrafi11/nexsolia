"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { useLanguage } from "@/context/LanguageContext";

interface BrandItem {
  name: string;
  logo: string;
  href: string;
}

const BRANDS: BrandItem[] = [
  { name: "Google Home", logo: "/media/brands/google-home.svg", href: "/solutions" },
  { name: "Amazon Alexa", logo: "/media/brands/amazon-alexa.svg", href: "/brand/alexa-en" },
  { name: "Apple HomeKit", logo: "/media/brands/apple-homekit.svg", href: "/solutions" },
  { name: "Samsung SmartThings", logo: "/media/brands/smartthings.svg", href: "/solutions" },
  { name: "Zigbee 3.0", logo: "/media/brands/zigbee.svg", href: "/solutions" },
  { name: "Matter", logo: "/media/brands/matter.svg", href: "/solutions" },
  { name: "Tuya Smart", logo: "/media/brands/tuya.png", href: "/brand/tuya" },
  { name: "Aqara", logo: "/media/brands/aqara.png", href: "/brand/aqara" },
  { name: "Sonoff", logo: "/media/brands/sonoff.png", href: "/brand/sonoff" },
  { name: "KNX", logo: "/media/brands/knx.svg", href: "/solutions" },
  { name: "Daikin VRF", logo: "/media/brands/daikin.svg", href: "/solutions" },
  { name: "Schneider Electric", logo: "/media/brands/schneider.svg", href: "/solutions" },
  { name: "Hikvision", logo: "/media/brands/hikvision.svg", href: "/brand/hikvision" },
  { name: "Yale", logo: "/media/brands/yale.svg", href: "/solutions" },
  { name: "Philips Hue", logo: "/media/brands/philips-hue.png", href: "/brand/philips" },
  { name: "EZVIZ", logo: "/media/brands/ezviz.png", href: "/brand/ezviz" },
];

export default function PartnersSection() {
  const trackRef = useRef<HTMLDivElement>(null);
  const groupRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<HTMLDivElement>(null);
  const { lang } = useLanguage();

  useEffect(() => {
    const track = trackRef.current;
    const group = groupRef.current;
    const view = viewRef.current;
    if (!track || !group || !view) return;

    const updateMarquee = () => {
      const w = group.getBoundingClientRect().width;
      if (!w) return;
      const duration = w / 34;
      track.style.setProperty("--aura-shift", `${-w}px`);
      track.style.setProperty("--aura-duration", `${duration}s`);
      view.classList.add("is-ready");
    };

    updateMarquee();
    window.addEventListener("resize", updateMarquee, { passive: true });
    return () => window.removeEventListener("resize", updateMarquee);
  }, []);

  return (
    <section id="aura-brands-en" lang={lang} dir="ltr">
      <div className="aura-head">
        <div className="aura-title">
          <h2>
            <em>{lang === "bn" ? "গ্লোবাল" : "Global"}</em>{" "}
            {lang === "bn" ? "ইকোসিস্টেম ও ব্র্যান্ড" : "Ecosystems & Brands"}
          </h2>
          <span className="kicker">
            {lang === "bn" ? "যাদের সাথে আমরা কাজ করি" : "We Integrate With"}
          </span>
        </div>

        <Link className="more" href="/solutions">
          {lang === "bn" ? "সব দেখুন →" : "View All →"}
        </Link>
      </div>

      <div className="aura-marquee-wrap">
        <div ref={viewRef} className="aura-marquee is-ready" aria-label="Brands">
          <div ref={trackRef} className="aura-track">
            {[0, 1, 2].map((copyIdx) => (
              <div
                key={copyIdx}
                ref={copyIdx === 0 ? groupRef : undefined}
                className="aura-group"
                aria-hidden={copyIdx > 0 ? "true" : undefined}
              >
                {BRANDS.map((b) => (
                  <Link
                    key={`${copyIdx}-${b.name}`}
                    className="aura-brand"
                    href={b.href}
                    aria-label={b.name}
                    tabIndex={copyIdx > 0 ? -1 : undefined}
                  >
                    <img
                      src={b.logo}
                      alt={`${b.name} logo`}
                      width={104}
                      height={46}
                      loading="lazy"
                      decoding="async"
                    />
                    <span>{b.name}</span>
                  </Link>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
