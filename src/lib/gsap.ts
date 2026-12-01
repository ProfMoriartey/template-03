"use client";

import gsap from "gsap";
import { CustomEase } from "gsap/CustomEase";

if (typeof window !== "undefined") {
  gsap.registerPlugin(CustomEase);
}

/**
 * The studio's springy ease: a fast rise, about 3% overshoot just before halfway, settled by two thirds.
 * Used for card moves, resets, page changes and the switch.
 */
export const SPRING =
  typeof window !== "undefined"
    ? CustomEase.create("vk-spring", "M0,0 C0.13,0 0.15,0.84 0.36,1.015 0.45,1.065 0.55,1.01 0.66,1 0.78,0.994 0.9,1 1,1")
    : "power3.out";

/** Soft ease-out for notes and small reveals */
export const SOFT_OUT = typeof window !== "undefined" ? CustomEase.create("vk-out", "M0,0 C0.26,0 0.04,1 1,1") : "power3.out";

/** Ease-in-out for the card flip into an arrangement page */
export const FLIGHT = typeof window !== "undefined" ? CustomEase.create("vk-flight", "M0,0 C0.4,0 0.02,1 1,1") : "power2.inOut";

export { gsap };

export const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export const isTouch = () => typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches;

/** Phone layout (the 35-cell grid). Keep in step with the media query in Board.module.css. */
export const isSmall = () => typeof window !== "undefined" && window.matchMedia("(max-width: 900px)").matches;
