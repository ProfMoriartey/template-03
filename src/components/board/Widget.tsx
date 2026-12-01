"use client";

import { useLayoutEffect, useRef, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import { activate, getFree, getServerUi, getUi, register, setFree, setPath, subscribeUi, type Free } from "@/lib/arrange";
import { isSmall } from "@/lib/gsap";
import type { Place } from "@/content/site";
import s from "./Board.module.css";

export type BoardItem = {
  id: string;
  lg: Place;
  sm: Place;
  /** Read out for the edit handle ("Move Meadow") */
  label: string;
  editable?: boolean;
  /** Stacking order (default 2) */
  z?: number;
  node: ReactNode;
};

const normalizeAngle = (a: number) => {
  a %= 360;
  if (a > 180) a -= 360;
  if (a < -180) a += 360;
  return a;
};

/**
 * One card on the board. Sits in its grid slot; in Arrange mode it can be dragged, turned with the
 * top handle, scaled from the corners (the opposite corner stays put), pinched on touch, or moved
 * with the keyboard. Hold Shift to snap to whole cells and 15° steps.
 */
export function Widget({ item, path }: { item: BoardItem; path: string }) {
  const slot = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const ui = useSyncExternalStore(subscribeUi, getUi, getServerUi);
  const editable = item.editable !== false;
  const active = editable && ui.editing && ui.active === item.id;

  useLayoutEffect(() => {
    const el = slot.current!;
    const card = inner.current!;
    const edit = box.current;
    const id = item.id;
    // a hidden page that Next shows again runs this before its board does
    setPath(path);

    const apply = (f: Free) => {
      el.style.transform = f.x || f.y ? `translate(${f.x}cqw, ${f.y}cqw)` : "";
      card.style.transform = f.r || f.s !== 1 ? `rotate(${f.r}deg) scale(${f.s})` : "";
      el.style.zIndex = f.z ? String(f.z) : "";
      if (edit) {
        edit.style.width = `${card.offsetWidth * f.s}px`;
        edit.style.height = `${card.offsetHeight * f.s}px`;
        edit.style.transform = `translate(-50%, -50%) rotate(${f.r}deg)`;
      }
    };
    const unregister = register({ id, label: item.label, editable, el, inner: card, apply });
    const ro = new ResizeObserver(() => apply(getFree(id)));
    ro.observe(card);
    if (!edit) {
      return () => {
        unregister();
        ro.disconnect();
      };
    }

    /* ─── helpers ─── */
    const frame = () => (el.closest("[data-board-frame]") as HTMLElement) ?? el.parentElement!;
    const boardW = () => frame().clientWidth;
    const cells = () => (isSmall() ? 35 : 61);
    const cellPx = () => boardW() / cells();
    const toCqw = (px: number) => (px / boardW()) * 100;
    const grabbing = (on: boolean) => document.body.toggleAttribute("data-grabbing", on);

    /* ─── drag and pinch (pointer events, so mouse, pen and touch share one path) ─── */
    const pointers = new Map<number, { x: number; y: number }>();
    let drag: { x: number; y: number; f: Free } | null = null;
    let pinch: { mx: number; my: number; d: number; a: number; f: Free } | null = null;

    const pinchStart = () => {
      const [a, b] = [...pointers.values()];
      pinch = {
        mx: (a.x + b.x) / 2,
        my: (a.y + b.y) / 2,
        d: Math.hypot(b.x - a.x, b.y - a.y) || 1,
        a: (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI,
        f: getFree(id),
      };
      drag = null;
    };

    const onDown = (e: PointerEvent) => {
      if ((e.target as HTMLElement).dataset.handle) return;
      e.preventDefault();
      edit.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      activate(id);
      grabbing(true);
      if (pointers.size === 2) pinchStart();
      else if (pointers.size === 1) drag = { x: e.clientX, y: e.clientY, f: getFree(id) };
    };

    const onMove = (e: PointerEvent) => {
      if (!pointers.has(e.pointerId)) return;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pinch && pointers.size >= 2) {
        const [a, b] = [...pointers.values()];
        const mx = (a.x + b.x) / 2;
        const my = (a.y + b.y) / 2;
        const d = Math.hypot(b.x - a.x, b.y - a.y) || 1;
        const ang = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
        const f = pinch.f;
        setFree(id, {
          ...f,
          x: f.x + toCqw(mx - pinch.mx),
          y: f.y + toCqw(my - pinch.my),
          s: Math.min(4, Math.max(cellPx() / Math.min(card.offsetWidth, card.offsetHeight), f.s * (d / pinch.d))),
          r: normalizeAngle(f.r + ang - pinch.a),
          z: getFree(id).z,
        });
        return;
      }
      if (!drag) return;
      let x = drag.f.x + toCqw(e.clientX - drag.x);
      let y = drag.f.y + toCqw(e.clientY - drag.y);
      if (e.shiftKey) {
        const step = 100 / cells();
        x = Math.round(x / step) * step;
        y = Math.round(y / step) * step;
      }
      setFree(id, { ...getFree(id), x, y });
    };

    const onUp = (e: PointerEvent) => {
      pointers.delete(e.pointerId);
      if (pointers.size < 2) pinch = null;
      if (pointers.size === 1) {
        const [p] = [...pointers.values()];
        drag = { x: p.x, y: p.y, f: getFree(id) };
      }
      if (pointers.size === 0) {
        drag = null;
        grabbing(false);
      }
    };

    /* ─── handles ─── */
    const onHandleDown = (e: PointerEvent) => {
      const h = e.target as HTMLElement;
      const kind = h.dataset.handle;
      if (!kind) return;
      e.preventDefault();
      e.stopPropagation();
      h.setPointerCapture(e.pointerId);
      activate(id);
      grabbing(true);
      const f0 = getFree(id);
      const sx = e.clientX;
      const sy = e.clientY;
      const w = card.offsetWidth;
      const hgt = card.offsetHeight;
      const rad = (f0.r * Math.PI) / 180;
      const cos = Math.cos(rad);
      const sin = Math.sin(rad);
      const rect = card.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;

      const move = (ev: PointerEvent) => {
        if (kind === "rot") {
          let a = Math.atan2(ev.clientY - cy, ev.clientX - cx) + Math.PI / 2;
          if (ev.shiftKey) {
            const step = (15 * Math.PI) / 180;
            a = Math.round(a / step) * step;
          }
          setFree(id, { ...getFree(id), r: normalizeAngle((a * 180) / Math.PI) });
          return;
        }
        // Corner: scale along the diagonal, keeping the opposite corner where it is
        const [kx, ky] = kind.split(",").map(Number);
        const dx = ev.clientX - sx;
        const dy = ev.clientY - sy;
        const lx = cos * dx + sin * dy;
        const ly = -sin * dx + cos * dy;
        const W0 = w * f0.s;
        const H0 = hgt * f0.s;
        const diag0 = Math.hypot(W0, H0);
        const proj = (lx * kx + ly * ky) / Math.SQRT2;
        const sMin = cellPx() / Math.min(w, hgt);
        let scale = Math.min(4, Math.max(sMin, (f0.s * Math.max(diag0 + proj, 1)) / diag0));
        if (ev.shiftKey) {
          const c = cellPx();
          scale = Math.max(sMin, (Math.round((w * scale) / c) * c) / w);
        }
        const gx = ((w * scale - W0) / 2) * kx;
        const gy = ((hgt * scale - H0) / 2) * ky;
        setFree(id, {
          ...getFree(id),
          s: scale,
          x: f0.x + toCqw(cos * gx - sin * gy),
          y: f0.y + toCqw(sin * gx + cos * gy),
        });
      };
      const up = () => {
        h.removeEventListener("pointermove", move);
        h.removeEventListener("pointerup", up);
        h.removeEventListener("pointercancel", up);
        grabbing(false);
      };
      h.addEventListener("pointermove", move);
      h.addEventListener("pointerup", up);
      h.addEventListener("pointercancel", up);
    };

    /* ─── keyboard ─── */
    const onKey = (e: KeyboardEvent) => {
      const f = getFree(id);
      const step = (e.shiftKey ? 1 : 0.25) * (100 / cells());
      const next = { ...f };
      switch (e.key) {
        case "ArrowLeft":
          next.x -= step;
          break;
        case "ArrowRight":
          next.x += step;
          break;
        case "ArrowUp":
          next.y -= step;
          break;
        case "ArrowDown":
          next.y += step;
          break;
        case "[":
          next.r = normalizeAngle(f.r - (e.shiftKey ? 15 : 5));
          break;
        case "]":
          next.r = normalizeAngle(f.r + (e.shiftKey ? 15 : 5));
          break;
        case "+":
        case "=":
          next.s = Math.min(4, f.s * 1.05);
          break;
        case "-":
          next.s = Math.max(0.3, f.s / 1.05);
          break;
        default:
          return;
      }
      e.preventDefault();
      activate(id);
      setFree(id, next);
    };
    const onFocus = () => activate(id);

    // Stop the browser from pinch-zooming or scrolling the page while a finger is on a card in Arrange mode
    const blockTouch = (e: TouchEvent) => {
      if (e.cancelable) e.preventDefault();
    };
    edit.addEventListener("touchstart", blockTouch, { passive: false });
    edit.addEventListener("touchmove", blockTouch, { passive: false });
    edit.addEventListener("pointerdown", onDown);
    edit.addEventListener("pointermove", onMove);
    edit.addEventListener("pointerup", onUp);
    edit.addEventListener("pointercancel", onUp);
    edit.addEventListener("pointerdown", onHandleDown, true);
    edit.addEventListener("keydown", onKey);
    edit.addEventListener("focus", onFocus);

    return () => {
      unregister();
      ro.disconnect();
      edit.removeEventListener("touchstart", blockTouch);
      edit.removeEventListener("touchmove", blockTouch);
      edit.removeEventListener("pointerdown", onDown);
      edit.removeEventListener("pointermove", onMove);
      edit.removeEventListener("pointerup", onUp);
      edit.removeEventListener("pointercancel", onUp);
      edit.removeEventListener("pointerdown", onHandleDown, true);
      edit.removeEventListener("keydown", onKey);
      edit.removeEventListener("focus", onFocus);
    };
  }, [item.id, item.label, editable, path]);

  const [c, r, w, h] = item.lg;
  const [cs, rs, ws, hs] = item.sm;
  const style = { "--c": c, "--r": r, "--w": w, "--h": h, "--cs": cs, "--rs": rs, "--ws": ws, "--hs": hs, "--z": item.z ?? 2 } as CSSProperties;

  return (
    <div ref={slot} className={`${s.widget} ${active ? s.active : ""}`} data-widget={item.id} style={style}>
      <div className={s.morph} data-morph="">
        <div ref={inner} className={s.inner} data-inner="">
          {item.node}
        </div>
        {editable && (
          <div
            ref={box}
            className={s.editbox}
            tabIndex={ui.editing ? 0 : -1}
            role="group"
            aria-label={`Move ${item.label}`}
            aria-describedby="arrange-help"
            hidden={!ui.editing}
          >
            <span className={`${s.handle} ${s.rot}`} data-handle="rot" />
            <span className={`${s.handle} ${s.tl}`} data-handle="-1,-1" />
            <span className={`${s.handle} ${s.tr}`} data-handle="1,-1" />
            <span className={`${s.handle} ${s.bl}`} data-handle="-1,1" />
            <span className={`${s.handle} ${s.br}`} data-handle="1,1" />
          </div>
        )}
      </div>
    </div>
  );
}
