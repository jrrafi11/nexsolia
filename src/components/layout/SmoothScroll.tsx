"use client";

import React from "react";

/**
 * Pure native scrolling wrapper.
 * Avoids scroll-hijacking (Lenis / virtual scrolling) that causes scroll freezing,
 * artificial limit clamping, and getting stuck when scrolling from top to bottom.
 */
export default function SmoothScroll({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
