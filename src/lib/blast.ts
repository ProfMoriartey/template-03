"use client";

/**
 * "Do not press": a blast centred on the button.
 *
 * - A flash and two shock rings spread from the button.
 * - The shock front travels at 2,600 px/s, so near cards move first.
 * - Every card is pushed straight away from the button (with a slight upward lift). Push falls off
 *   with distance: (1 − d / R)², R = 1.1 × the larger screen side. A card next to the button flies
 *   about 17 cells; one a screen away barely moves 1. Each turns 4°–30° the same way.
 * - Cards rattle for half a second on top of the push, and the whole page shakes from the blast point.
 * - Seven sunflowers are thrown up out of the button into the physics layer.
 * - The cards stay where they land: the header shows "Tidy up" (reset), and a saved link keeps the mess.
 * Written by Chrollo.
 */
import { emit, getFree, setFree, widgets, type Free } from "@/lib/arrange";
import { gsap, isSmall, prefersReducedMotion, SPRING } from "@/lib/gsap";
import { activeFrame } from "@/lib/dom";

const SHOCK_SPEED = 2600; // px/s
const MAX_PUSH_CELLS = 16;
const MIN_PUSH_CELLS = 0.8;

/** Damped wobble: rises to 1 at step 3, then dies away. */
const damp = (i: number) => (i / 3) * Math.exp(1 - i / 3);

let busy = 0;

export function blast(px: number, py: number, source?: HTMLElement) {
  const reduce = prefersReducedMotion();
  const frame = activeFrame();
  if (!frame) return;
  const boardW = frame.clientWidth;
  const cell = boardW / (isSmall() ? 35 : 61);
  const R = Math.max(window.innerWidth, window.innerHeight) * 1.1;
  const cx = px - window.scrollX;
  const cy = py - window.scrollY;

  if (source) gsap.fromTo(source, { scale: 0.88 }, { scale: 1, duration: 0.6, ease: "elastic.out(1, 0.35)" });
  if ("vibrate" in navigator) navigator.vibrate?.([25, 30, 60]);

  for (const w of widgets()) {
    if (!w.editable) continue;
    const r = w.el.getBoundingClientRect();
    const wx = r.left + r.width / 2 + window.scrollX;
    const wy = r.top + r.height / 2 + window.scrollY;
    let dx = wx - px;
    let dy = wy - py;
    const d = Math.hypot(dx, dy);
    if (d < 1) {
      dx = Math.random() - 0.5;
      dy = -1;
    }
    let nx = dx / (d || 1);
    let ny = dy / (d || 1) - 0.25; // lift
    const nl = Math.hypot(nx, ny) || 1;
    nx /= nl;
    ny /= nl;
    const f = Math.pow(Math.max(0, 1 - d / R), 2);
    const pushCells = reduce ? Math.min(2, MIN_PUSH_CELLS + 4 * f) : MIN_PUSH_CELLS + MAX_PUSH_CELLS * f;
    const push = (pushCells * cell * (0.85 + Math.random() * 0.3) * 100) / boardW; // in cqw
    const turn = (Math.random() < 0.5 ? -1 : 1) * (reduce ? 2 + 4 * f : 4 + 26 * f);

    const from = getFree(w.id);
    // Keep the card's centre on the board (one cell in from either side) and its top below the board's top
    const fr = frame.getBoundingClientRect();
    const toPct = (v: number) => (v / boardW) * 100;
    const slotCenterX = toPct(r.left + r.width / 2 - fr.left) - from.x;
    const slotTop = toPct(r.top - fr.top) - from.y;
    const edge = toPct(cell);
    const to: Free = {
      ...from,
      x: Math.min(100 - edge - slotCenterX, Math.max(edge - slotCenterX, from.x + nx * push)),
      y: Math.max(edge * 4 - slotTop, from.y + ny * push),
      r: from.r + turn,
    };

    const proxy = { ...from };
    const rattle = { x: 0, y: 0, r: 0 };
    const delay = reduce ? 0 : d / SHOCK_SPEED;
    const tl = gsap.timeline({
      delay,
      onUpdate: () => setFree(w.id, { ...proxy, x: proxy.x + rattle.x, y: proxy.y + rattle.y, r: proxy.r + rattle.r, z: getFree(w.id).z }, { silent: true }),
      onComplete: () => setFree(w.id, { ...getFree(w.id), x: proxy.x, y: proxy.y, r: proxy.r }),
    });
    tl.to(proxy, { x: to.x, y: to.y, r: to.r, duration: reduce ? 0.3 : 0.95, ease: reduce ? "power2.out" : "expo.out" }, 0);
    if (!reduce) {
      const amp = ((0.6 * cell) / boardW) * 100 * (0.3 + f);
      for (let i = 1; i <= 9; i++) {
        const k = damp(i);
        tl.to(rattle, { x: (Math.random() * 2 - 1) * amp * k, y: (Math.random() * 2 - 1) * amp * k, r: (Math.random() * 2 - 1) * 4 * k * (0.3 + f), duration: 0.05, ease: "power4.out" }, (i - 1) * 0.05);
      }
      tl.to(rattle, { x: 0, y: 0, r: 0, duration: 0.25, ease: SPRING }, 0.45);
    }
  }

  if (reduce) return;

  /* page shake, pivoting on the blast point */
  const shakers = [...document.querySelectorAll<HTMLElement>("[data-shake]")].filter((el) => el.getClientRects().length > 0);
  busy += 1;
  const id = busy;
  const amp = window.innerWidth * 0.011;
  const shake = gsap.timeline({
    onStart: () => shakers.forEach((el) => gsap.set(el, { transformOrigin: `${cx - el.getBoundingClientRect().left}px ${cy - el.getBoundingClientRect().top}px` })),
    onComplete: () => {
      if (id === busy) gsap.set(shakers, { clearProps: "transform,transformOrigin" });
    },
  });
  for (let i = 1; i <= 14; i++) {
    const k = damp(i);
    shake.to(shakers, { x: (Math.random() * 2 - 1) * amp * k, y: (Math.random() * 2 - 1) * amp * k, rotation: (Math.random() * 2 - 1) * 0.8 * k, duration: 0.055, ease: "power4.out" });
  }
  shake.to(shakers, { x: 0, y: 0, rotation: 0, duration: 0.2 });

  /* flash and shock rings */
  const flash = document.createElement("div");
  flash.className = "vk-flash";
  flash.style.background = `radial-gradient(circle at ${cx}px ${cy}px, rgb(255 248 232 / 0.9), rgb(255 248 232 / 0.35) 18%, transparent 45%)`;
  document.body.appendChild(flash);
  gsap.to(flash, { opacity: 0, duration: 0.4, ease: "power2.out", onComplete: () => flash.remove() });

  const css = getComputedStyle(document.documentElement);
  ["--edit", "--petal"].forEach((token, i) => {
    const ring = document.createElement("div");
    ring.className = "vk-ring";
    ring.style.borderColor = css.getPropertyValue(token).trim() || "#2b33d1";
    document.body.appendChild(ring);
    const size = R * (i ? 0.9 : 1.25);
    gsap.fromTo(
      ring,
      { left: cx, top: cy, width: 0, height: 0, xPercent: -50, yPercent: -50, borderWidth: 10, opacity: 0.95 },
      { width: size, height: size, borderWidth: 0, opacity: 0, duration: 0.75, delay: i * 0.07, ease: "power2.out", onComplete: () => ring.remove() },
    );
  });

  /* sunflowers out of the button */
  const scale = Math.sqrt(Math.min(1.4, Math.max(0.5, window.innerWidth / 1440)));
  for (let i = 0; i < 7; i++) {
    const a = -Math.PI * (0.12 + (0.76 * i) / 6) + (Math.random() - 0.5) * 0.15;
    const speed = (900 + Math.random() * 600) * scale;
    emit("spawn", { x: px, y: py, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, spin: (Math.random() - 0.5) * 12 });
  }
}
