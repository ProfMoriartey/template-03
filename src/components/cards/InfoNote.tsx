"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { gsap, prefersReducedMotion, SOFT_OUT } from "@/lib/gsap";
import s from "./Cards.module.css";

/**
 * The "i" on a card. Pressing it grows the round button into a note: its open size is measured,
 * then width, height and corner radius tween from the button's (0.5 s), and the text fades in late.
 */
export function InfoNote({ label, children }: { label: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const openBtn = useRef<HTMLButtonElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const from = useRef<{ w: number; h: number; r: number } | null>(null);

  const toggle = (next: boolean) => {
    const el = box.current!;
    from.current = { w: el.offsetWidth, h: el.offsetHeight, r: parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0 };
    setOpen(next);
  };

  useLayoutEffect(() => {
    const el = box.current;
    const start = from.current;
    if (!el || !start) return;
    from.current = null;
    const end = { w: el.offsetWidth, h: el.offsetHeight, r: parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0 };
    const d = prefersReducedMotion() ? 0 : 0.5;
    gsap.fromTo(el, { width: start.w, height: start.h, borderRadius: start.r }, { width: end.w, height: end.h, borderRadius: end.r, duration: d, ease: SOFT_OUT, clearProps: "width,height,borderRadius" });
    if (open && body.current) gsap.fromTo(body.current, { autoAlpha: 0 }, { autoAlpha: 1, duration: d * 0.7, delay: d * 0.3, ease: "power4.in" });
    (open ? closeBtn : openBtn).current?.focus({ preventScroll: true });
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && toggle(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <div ref={box} className={`${s.info} ${open ? s.infoOpen : ""}`}>
      <button ref={openBtn} type="button" className={s.infoButton} aria-expanded={open} aria-label={`About ${label}`} onClick={() => toggle(true)}>
        i
      </button>
      <div ref={body} className={s.infoBody} role="note">
        {children}
        <button ref={closeBtn} type="button" className={s.infoClose} aria-label="Close note" onClick={() => toggle(false)}>
          ✕
        </button>
      </div>
    </div>
  );
}
