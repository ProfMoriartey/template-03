"use client";

import { useEffect, useRef } from "react";
import { emit, getFree, on, widgets } from "@/lib/arrange";
import { gsap, isSmall } from "@/lib/gsap";
import { TUNE, World, type Ball, type Box } from "@/lib/physics";
import { SUN_SHADE, sunflowerSVG } from "@/lib/sunflower";
import { activeFrame, activeMain } from "@/lib/dom";
import s from "./Garden.module.css";

const MAX_DESKTOP = 60;
const MAX_PHONE = 30;
/** Card hitboxes are re-read from the page this often (ms) */
const SYNC_MS = 33;

/**
 * The page-sized layer the sunflowers live in. It runs only while there are flowers moving,
 * reads card hitboxes 30 times a second (with their rotation, scale and speed), and sleeps once
 * every flower has come to rest.
 */
export function Garden() {
  const layer = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = layer.current!;
    const world = new World();
    const prev = new Map<string, { cx: number; cy: number; ang: number; t: number }>();
    let raf = 0;
    let running = false;
    let last = 0;
    let lastSync = 0;
    let still = 0;

    const metrics = () => {
      const frame = activeFrame();
      const bw = frame?.clientWidth ?? window.innerWidth;
      const cell = bw / (isSmall() ? 35 : 61);
      world.gravity = TUNE.gravity * (bw / 1440) * (isSmall() ? 2 : 1);
      world.width = document.documentElement.clientWidth;
      // The floor is the bottom of the page on screen. Measured from the page itself, never from the
      // document, which includes this layer and would keep it (and the scroll) as tall as the longest page.
      const main = activeMain();
      world.height = main ? main.offsetTop + main.offsetHeight : window.innerHeight;
      root.style.height = `${world.height}px`;
      return { cell };
    };

    const radiusOf = (el: Element | null, w: number, h: number) => {
      if (!el) return 0;
      if ((el as HTMLElement).dataset?.round !== undefined) return Math.min(w, h) / 2;
      const v = getComputedStyle(el).borderTopLeftRadius;
      return v.endsWith("%") ? (parseFloat(v) / 100) * Math.min(w, h) : parseFloat(v) || 0;
    };

    const sync = (t: number) => {
      lastSync = t;
      const boxes: Box[] = [];
      const sx = window.scrollX;
      const sy = window.scrollY;
      for (const w of widgets()) {
        const f = getFree(w.id);
        const parts = w.inner.querySelectorAll<HTMLElement>("[data-hitbox]");
        const list: { key: string; cx: number; cy: number; hw: number; hh: number; ang: number; rad: number }[] = [];
        if (parts.length) {
          parts.forEach((p, i) => {
            const r = p.getBoundingClientRect();
            if (!r.width) return;
            list.push({ key: `${w.id}:${i}`, cx: r.left + r.width / 2 + sx, cy: r.top + r.height / 2 + sy, hw: r.width / 2, hh: r.height / 2, ang: 0, rad: 0 });
          });
        } else {
          const slot = w.el.getBoundingClientRect();
          const cw = w.inner.offsetWidth * f.s;
          const ch = w.inner.offsetHeight * f.s;
          if (!cw) continue;
          const shape = (w.inner.querySelector("[data-round]") as HTMLElement | null) ?? w.inner.firstElementChild;
          list.push({ key: w.id, cx: slot.left + slot.width / 2 + sx, cy: slot.top + slot.height / 2 + sy, hw: cw / 2, hh: ch / 2, ang: (f.r * Math.PI) / 180, rad: radiusOf(shape, cw, ch) });
        }
        for (const b of list) {
          const p = prev.get(b.key);
          const dt = p ? Math.max(0.001, (t - p.t) / 1000) : 1;
          boxes.push({ ...b, vx: p ? (b.cx - p.cx) / dt : 0, vy: p ? (b.cy - p.cy) / dt : 0, va: p ? (b.ang - p.ang) / dt : 0 });
          prev.set(b.key, { cx: b.cx, cy: b.cy, ang: b.ang, t });
        }
      }
      world.boxes = boxes;
    };

    const render = () => {
      for (const b of world.balls) {
        b.el.style.transform = `translate3d(${b.x - b.r}px, ${b.y - b.r}px, 0)`;
        (b.el.firstElementChild as HTMLElement).style.transform = `rotate(${b.a}rad)`;
      }
    };

    const tick = (t: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(1 / 30, Math.max(0, (t - last) / 1000));
      last = t;
      if (document.hidden || !dt) return;
      if (t - lastSync > SYNC_MS) sync(t);
      world.step(dt);
      render();
      const moving = world.balls.some((b) => b.held || Math.hypot(b.vx, b.vy) > 12);
      still = moving ? 0 : still + 1;
      if (world.balls.length === 0 || still > 90) stop();
    };

    const start = () => {
      still = 0;
      if (running) return;
      running = true;
      metrics();
      last = performance.now();
      sync(last);
      raf = requestAnimationFrame(tick);
    };
    const stop = () => {
      running = false;
      cancelAnimationFrame(raf);
    };

    const removeBall = (b: Ball, fade = true) => {
      world.balls = world.balls.filter((x) => x !== b);
      if (!fade) return b.el.remove();
      gsap.to(b.el.firstElementChild, { scale: 0, opacity: 0, duration: 0.3, ease: "power2.in", onComplete: () => b.el.remove() });
    };

    const spawn = ({ x, y, vx, vy, spin = 0 }: { x: number; y: number; vx: number; vy: number; spin?: number }) => {
      const { cell } = metrics();
      const r = cell * (isSmall() ? 1.5 : 1);
      const el = document.createElement("div");
      el.className = s.ball;
      el.style.width = el.style.height = `${r * 2}px`;
      el.innerHTML = `<div class="${s.spin}">${sunflowerSVG()}</div><div class="${s.shade}" style="background:${SUN_SHADE}"></div>`;
      root.appendChild(el);
      const ball: Ball = { x, y, vx, vy, r: r * 0.92, a: 0, av: spin, el, held: false, tx: x, ty: y };
      world.balls.push(ball);
      const max = isSmall() ? MAX_PHONE : MAX_DESKTOP;
      while (world.balls.length > max) removeBall(world.balls[0]);

      // grab and throw
      el.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        el.setPointerCapture(e.pointerId);
        ball.held = true;
        ball.tx = e.clientX + window.scrollX;
        ball.ty = e.clientY + window.scrollY;
        document.body.toggleAttribute("data-grabbing", true);
        start();
      });
      el.addEventListener("pointermove", (e) => {
        if (!ball.held) return;
        ball.tx = e.clientX + window.scrollX;
        ball.ty = e.clientY + window.scrollY;
      });
      const release = () => {
        if (!ball.held) return;
        ball.held = false;
        document.body.toggleAttribute("data-grabbing", false);
        emit("thrown");
      };
      el.addEventListener("pointerup", release);
      el.addEventListener("pointercancel", release);
      render();
      start();
    };

    const clear = () => {
      root.style.height = "0px";
      [...world.balls].forEach((b) => removeBall(b));
      prev.clear();
      stop();
    };

    const offSpawn = on("spawn", spawn);
    const offMoved = on("moved", () => world.balls.length && start());
    const offLeave = on("leave", clear);
    const onResize = () => {
      if (!world.balls.length) return;
      metrics();
      start();
    };
    window.addEventListener("resize", onResize);

    return () => {
      offSpawn();
      offMoved();
      offLeave();
      window.removeEventListener("resize", onResize);
      stop();
      world.balls.forEach((b) => b.el.remove());
      world.balls = [];
    };
  }, []);

  return <div ref={layer} className={s.layer} aria-hidden="true" />;
}
