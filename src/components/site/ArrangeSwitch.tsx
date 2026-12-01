"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { emit, getServerUi, getUi, on, setEditing, subscribeUi, toggleEditing } from "@/lib/arrange";
import { gsap, prefersReducedMotion } from "@/lib/gsap";
import { SUN_SHADE, sunflowerSVG } from "@/lib/sunflower";
import { site } from "@/content/site";
import s from "./Header.module.css";

const ELASTIC = { duration: 0.5, ease: "elastic.out(0.5, 0.5)" };
/** Pull the ball this many track lengths away and it comes off the switch */
const BREAK_DISTANCE = 4;
/** Rubber band past the ends of the track: overshoot is damped by 1 / (1 + overshoot × 0.9) */
const FRICTION = 0.9;
const THROWN_KEY = "vk-thrown";
const TUG_EVERY_MS = 7000;

const readThrown = () => {
  try {
    return localStorage.getItem(THROWN_KEY) === "1";
  } catch {
    return false;
  }
};

/**
 * The Arrange switch. Click it (or press Shift+G) to turn edit mode on and off. The ball is a
 * sunflower: drag it and the track stretches like rubber; pull it far enough and it comes off and
 * falls into the page as a real physics object, while a new one grows back in the switch.
 */
export function ArrangeSwitch() {
  const track = useRef<HTMLButtonElement>(null);
  const bg = useRef<HTMLSpanElement>(null);
  const ball = useRef<HTMLSpanElement>(null);
  const sun = useRef<HTMLSpanElement>(null);
  const ui = useSyncExternalStore(subscribeUi, getUi, getServerUi);
  const [hint, setHint] = useState(false);
  const editingRef = useRef(ui.editing);

  // the sunflower SVG, stamped once on the client
  useEffect(() => {
    if (sun.current && !sun.current.innerHTML) sun.current.innerHTML = sunflowerSVG("switch");
  }, []);

  // ball follows the mode
  useEffect(() => {
    editingRef.current = ui.editing;
    const t = track.current;
    const b = ball.current;
    if (!t || !b) return;
    const travel = t.clientWidth - b.offsetWidth;
    gsap.to(b, { x: ui.editing ? travel : 0, y: 0, ...ELASTIC, duration: prefersReducedMotion() ? 0.01 : ELASTIC.duration });
  }, [ui.editing]);

  // the hint and the little tug that shows the sunflower can be pulled
  useEffect(() => {
    if (!site.arrange.enabled || readThrown()) return;
    const show = window.setTimeout(() => setHint(true), site.arrange.hintShowAfterMs);
    const off = on("thrown", () => {
      setHint(false);
      try {
        localStorage.setItem(THROWN_KEY, "1");
      } catch {
        /* the hint just shows again next visit */
      }
    });
    return () => {
      clearTimeout(show);
      off();
    };
  }, []);

  useEffect(() => {
    const t = track.current!;
    const b = ball.current!;
    const back = bg.current!;
    const sunEl = sun.current!;
    const travel = () => t.clientWidth - b.offsetWidth;
    const rest = () => (editingRef.current ? travel() : 0);
    const tx = () => gsap.getProperty(b, "x") as number;
    const ty = () => gsap.getProperty(b, "y") as number;

    const friction = (dx: number, start: number) => {
      const len = travel();
      const pos = start + dx;
      const ratio = pos / len;
      if (ratio < 0) return pos / (1 - ratio * FRICTION) - start;
      if (ratio > 1) return (pos - len) / (1 + (ratio - 1) * FRICTION) - start + len;
      return dx;
    };

    /** Past either end the track stretches longer and thinner, and the ball shrinks to match */
    const stretch = (pos: number) => {
      const len = travel();
      const tw = t.clientWidth;
      const th = t.clientHeight;
      const p = (2 * pos) / len - 1;
      if (Math.abs(p) > 1) {
        const over = pos < 0 ? -pos : pos - len;
        const wide = tw + over;
        const a = wide / tw;
        gsap.set(back, { width: wide - b.offsetWidth * (1 - 1 / a), height: th / a, left: pos > len ? 0 : "auto", right: pos < 0 ? 0 : "auto", top: "50%", yPercent: -50 });
        gsap.set(b, { scale: 1 / a });
      }
      const lead = 0.2 * b.offsetWidth * Math.max(0, Math.min(1, (p + 1) / 2));
      gsap.set(b, { x: pos * 0.8 + lead });
    };

    const restoreBackOnly = () => {
      gsap.to(back, { width: t.clientWidth, height: t.clientHeight, left: 0, right: "auto", ...ELASTIC, onComplete: () => void gsap.set(back, { clearProps: "all" }) });
    };
    const restoreBack = () => {
      gsap.to(back, { width: t.clientWidth, height: t.clientHeight, left: 0, right: "auto", ...ELASTIC, onComplete: () => void gsap.set(back, { clearProps: "all" }) });
      gsap.to(b, { scale: 1, ...ELASTIC });
    };

    /* pointer speed, for the throw */
    const samples: { x: number; y: number; t: number }[] = [];
    const sample = (e: PointerEvent) => {
      samples.push({ x: e.clientX, y: e.clientY, t: performance.now() });
      while (samples.length > 5) samples.shift();
    };
    const velocity = () => {
      if (samples.length < 2) return { vx: 0, vy: 0 };
      const a = samples[0];
      const z = samples[samples.length - 1];
      const dt = Math.max(0.016, (z.t - a.t) / 1000);
      return { vx: (z.x - a.x) / dt, vy: (z.y - a.y) / dt };
    };

    let dragging = false;
    let free = false;
    let moved = false;
    let start = { x: 0, y: 0, bx: 0, by: 0 };
    let suppressClick = false;
    let tugging: gsap.core.Tween | null = null;

    const onDown = (e: PointerEvent) => {
      e.preventDefault();
      tugging?.kill();
      tugging = null;
      b.setPointerCapture(e.pointerId);
      dragging = true;
      free = false;
      moved = false;
      samples.length = 0;
      sample(e);
      start = { x: e.clientX, y: e.clientY, bx: tx(), by: ty() };
      gsap.killTweensOf(b);
      document.body.toggleAttribute("data-grabbing", true);
    };

    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      sample(e);
      let dx = e.clientX - start.x;
      const dy = e.clientY - start.y;
      if (Math.abs(dx) > 2 || Math.abs(dy) > 2) moved = true;
      const len = travel();
      const l = (start.bx + dx) / len - 0.5;
      const u = Math.abs(dy) / len;
      if (!free && Math.hypot(l, u) > BREAK_DISTANCE) {
        free = true;
        restoreBack();
      }
      if (free) {
        gsap.to(b, { x: start.bx + dx, y: start.by + dy, ...ELASTIC, overwrite: true });
        return;
      }
      dx = friction(dx, start.bx);
      stretch(start.bx + dx);
    };

    const onUp = () => {
      if (!dragging) return;
      dragging = false;
      document.body.toggleAttribute("data-grabbing", false);
      suppressClick = moved;
      requestAnimationFrame(() => (suppressClick = false));
      if (free) {
        const r = b.getBoundingClientRect();
        const { vx, vy } = velocity();
        emit("spawn", { x: r.left + r.width / 2 + window.scrollX, y: r.top + r.height / 2 + window.scrollY, vx, vy, spin: vx / 60 });
        emit("thrown");
        // a new sunflower grows back in the switch
        gsap.killTweensOf(b);
        gsap.set(b, { x: rest(), y: 0, scale: 1 });
        gsap.fromTo(sunEl, { scale: 0, rotate: -90 }, { scale: 1, rotate: 0, duration: 0.7, ease: "elastic.out(0.8, 0.45)", delay: 0.15 });
        free = false;
        restoreBackOnly();
        return;
      } else if (moved) {
        const progress = tx() / travel();
        const on = progress > 0.5;
        if (on === editingRef.current) gsap.to(b, { x: rest(), y: 0, ...ELASTIC });
        setEditing(on);
      }
      restoreBack();
    };

    const onClick = () => {
      if (suppressClick) return;
      toggleEditing();
    };

    const onKey = (e: KeyboardEvent) => {
      const el = document.activeElement as HTMLElement | null;
      if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT" || el.isContentEditable)) return;
      if (e.shiftKey && e.key.toLowerCase() === "g") toggleEditing();
    };

    // The tug: every few seconds, until the visitor has thrown one, the sunflower strains against the track
    const tugTimer = window.setInterval(() => {
      if (dragging || readThrown() || prefersReducedMotion() || document.hidden || !site.arrange.enabled) return;
      const from = rest();
      const proxy = { d: 0 };
      const dir = editingRef.current ? 1 : -1;
      tugging = gsap.to(proxy, {
        d: dir * b.offsetWidth * 1.4,
        duration: 0.32,
        ease: "power2.in",
        yoyo: true,
        repeat: 1,
        onUpdate: () => stretch(from + friction(proxy.d, from)),
        onComplete: () => {
          tugging = null;
          gsap.to(b, { x: rest(), ...ELASTIC });
          restoreBack();
        },
      });
    }, TUG_EVERY_MS);

    b.addEventListener("pointerdown", onDown);
    b.addEventListener("pointermove", onMove);
    b.addEventListener("pointerup", onUp);
    b.addEventListener("pointercancel", onUp);
    t.addEventListener("click", onClick);
    window.addEventListener("keydown", onKey);
    return () => {
      clearInterval(tugTimer);
      tugging?.kill();
      b.removeEventListener("pointerdown", onDown);
      b.removeEventListener("pointermove", onMove);
      b.removeEventListener("pointerup", onUp);
      b.removeEventListener("pointercancel", onUp);
      t.removeEventListener("click", onClick);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  if (!site.arrange.enabled) return null;

  return (
    <div className={s.switchWrap}>
      <button ref={track} type="button" className={s.track} aria-pressed={ui.editing} aria-label={site.arrange.switchLabel} title={`${site.arrange.switchLabel} (Shift+G)`} data-on={ui.editing ? "" : undefined}>
        <span ref={bg} className={s.trackBg} />
        <span ref={ball} className={s.ball}>
          <span ref={sun} className={s.sun} />
          <span className={s.sunShade} style={{ background: SUN_SHADE }} />
        </span>
      </button>
      <p className={s.hint} data-show={hint ? "" : undefined} aria-hidden={!hint}>
        <svg viewBox="0 0 60 40" className={s.hintArrow} aria-hidden="true">
          <path d="M4 34 C 18 36, 40 30, 52 10" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M44 10 L53 8 L54 17" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        {site.arrange.hint}
      </p>
    </div>
  );
}
