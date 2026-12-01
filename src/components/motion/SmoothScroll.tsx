"use client";

import Lenis from "lenis";
import { useEffect, type ReactNode } from "react";
import { gsap, isTouch, prefersReducedMotion } from "@/lib/gsap";

let current: Lenis | null = null;

/** The active smooth-scroll instance, or null (touch screens, reduced motion, or not mounted yet). */
export const getLenis = () => current;

/**
 * Smooth scrolling on GSAP's ticker. Lerp 0.12: each frame closes 12% of the gap to the target.
 * Off on touch screens (native scrolling feels right there) and with reduced motion.
 */
export function SmoothScroll({ children }: { children: ReactNode }) {
  useEffect(() => {
    if (prefersReducedMotion() || isTouch()) return;
    const instance = new Lenis({ lerp: 0.12, smoothWheel: true, autoRaf: false, allowNestedScroll: true });
    const tick = (time: number) => instance.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(100, 16);
    current = instance;
    return () => {
      gsap.ticker.remove(tick);
      instance.destroy();
      if (current === instance) current = null;
    };
  }, []);

  return <>{children}</>;
}
