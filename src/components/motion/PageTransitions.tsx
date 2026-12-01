"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef } from "react";
import { emit, setEditing } from "@/lib/arrange";
import { FLIGHT, gsap, isSmall, prefersReducedMotion, SPRING } from "@/lib/gsap";
import { getLenis } from "./SmoothScroll";
import { activeMain } from "@/lib/dom";

type Snapshot = { rect: DOMRect; clone: HTMLElement };
type Pending = {
  clone: HTMLElement;
  old: Map<string, Snapshot>;
  flipId: string | null;
  restoreY: number | null;
  hash: string;
  timer: number;
};

const DURATION = 0.8;

/**
 * Page changes without a reload, where cards keep their identity.
 *
 * Leaving: the current page is frozen as a fixed copy on top, and every card's rect is recorded.
 * Entering: a card whose id is on both pages tweens from its old rect (x, y, width, height) to its
 * new one. Cards only on the old page slide off to their nearest side, plus 10% of the screen;
 * cards only on the new page slide in from their nearest side. A card that starts or ends off
 * screen travels from or to 2 cells beyond the edge, so nothing streaks across the page.
 * A clicked arrangement card flips over on its X axis on the way to its own page.
 *
 * Internal links are plain <a> tags; this intercepts them (see eslint.config.mjs).
 */
export function PageTransitions() {
  const router = useRouter();
  const path = usePathname();
  const pending = useRef<Pending | null>(null);
  const scrollMemo = useRef(new Map<string, number>());

  useEffect(() => {
    const prefetched = new Set<string>();
    const internal = (e: Event) => {
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || a.target || a.hasAttribute("download")) return null;
      const url = new URL(a.href, window.location.href);
      if (url.origin !== window.location.origin) return null;
      return { a, url };
    };

    const onOver = (e: PointerEvent) => {
      const hit = internal(e);
      if (!hit || prefetched.has(hit.url.pathname)) return;
      prefetched.add(hit.url.pathname);
      router.prefetch(hit.url.pathname);
    };

    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const hit = internal(e);
      if (!hit) return;
      const { a, url } = hit;
      if (url.pathname === window.location.pathname) {
        // same page: hash links scroll smoothly, anything else does nothing
        if (url.hash) {
          const el = activeMain()?.querySelector<HTMLElement>(`#${CSS.escape(url.hash.slice(1))}`);
          if (el) {
            e.preventDefault();
            const lenis = getLenis();
            if (lenis) lenis.scrollTo(el, { offset: -80 });
            else el.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth" });
          }
        } else e.preventDefault();
        return;
      }
      e.preventDefault();
      if (pending.current) return;
      go(url, a);
    };

    const go = (url: URL, a: HTMLAnchorElement) => {
      scrollMemo.current.set(window.location.pathname, window.scrollY);
      emit("leave");
      setEditing(false);

      const main = activeMain();
      if (!main) {
        router.push(url.pathname + url.search + url.hash);
        return;
      }
      const clone = main.cloneNode(true) as HTMLElement;
      // canvases do not copy their pixels
      const srcC = main.querySelectorAll("canvas");
      clone.querySelectorAll("canvas").forEach((c, i) => {
        const src = srcC[i];
        if (!src || !src.width) return;
        c.width = src.width;
        c.height = src.height;
        c.getContext("2d")?.drawImage(src, 0, 0);
      });
      clone.querySelectorAll("[id]").forEach((el) => el.removeAttribute("id"));
      clone.removeAttribute("id");
      clone.setAttribute("aria-hidden", "true");
      clone.inert = true;
      const mr = main.getBoundingClientRect();
      Object.assign(clone.style, { position: "fixed", top: `${mr.top}px`, left: `${mr.left}px`, width: `${mr.width}px`, zIndex: "50", pointerEvents: "none", margin: "0" });
      document.body.appendChild(clone);

      const old = new Map<string, Snapshot>();
      const cloneWidgets = clone.querySelectorAll<HTMLElement>("[data-widget]");
      main.querySelectorAll<HTMLElement>("[data-widget]").forEach((el, i) => {
        old.set(el.dataset.widget!, { rect: el.getBoundingClientRect(), clone: cloneWidgets[i] });
      });

      const flipId = a.hasAttribute("data-flip") ? ((a.closest("[data-widget]") as HTMLElement | null)?.dataset.widget ?? null) : null;
      const restoreY = a.hasAttribute("data-restore-scroll") ? (scrollMemo.current.get(url.pathname) ?? null) : null;
      // if the page never arrives, drop the frozen copy so the site stays usable
      const timer = window.setTimeout(() => {
        clone.remove();
        pending.current = null;
      }, 6000);
      pending.current = { clone, old, flipId, restoreY, hash: url.hash, timer };
      getLenis()?.stop();
      router.push(url.pathname + url.search + url.hash, { scroll: false });
    };

    document.addEventListener("click", onClick);
    document.addEventListener("pointerover", onOver);
    return () => {
      document.removeEventListener("click", onClick);
      document.removeEventListener("pointerover", onOver);
    };
  }, [router]);

  // The new page is in the DOM (this runs after the page's own layout effects)
  useLayoutEffect(() => {
    const p = pending.current;
    if (!p) return;
    pending.current = null;
    clearTimeout(p.timer);
    const { clone, old, flipId } = p;
    const lenis = getLenis();

    const main = activeMain();

    // where the new page starts
    let y = p.restoreY ?? 0;
    if (p.hash) {
      const target = main?.querySelector(`#${CSS.escape(p.hash.slice(1))}`);
      if (target) y = target.getBoundingClientRect().top + window.scrollY - 90;
    }
    window.scrollTo(0, Math.max(0, y));
    lenis?.scrollTo(Math.max(0, y), { immediate: true, force: true });

    main?.focus({ preventScroll: true });

    const finish = () => {
      clone.remove();
      lenis?.start();
      document.querySelectorAll<HTMLElement>("[data-morph]").forEach((m) => gsap.set(m, { clearProps: "all" }));
    };

    if (prefersReducedMotion() || !main) {
      gsap.to(clone, { opacity: 0, duration: 0.25, onComplete: finish });
      return;
    }

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const cell = (main.querySelector("[data-board-frame]")?.clientWidth ?? vw) / (isSmall() ? 35 : 61);
    const off = (r: DOMRect | { top: number; bottom: number }) => r.bottom < 0 || r.top > vh;
    const tl = gsap.timeline({ defaults: { duration: DURATION, ease: SPRING }, onComplete: finish });
    const matched = new Set<string>();

    main.querySelectorAll<HTMLElement>("[data-widget]").forEach((el) => {
      const id = el.dataset.widget!;
      const morph = el.querySelector<HTMLElement>("[data-morph]");
      if (!morph) return;
      const nr = el.getBoundingClientRect();
      const o = old.get(id);
      if (o) {
        matched.add(id);
        const or = o.rect;
        if (off(or) && off(nr)) {
          o.clone.style.visibility = "hidden";
          return;
        }
        // start or end just past the screen edge when off screen
        let oy = or.top;
        if (or.top > vh) oy = vh + 2 * cell;
        else if (or.bottom < 0) oy = -or.height - 2 * cell;
        let endY = 0;
        if (nr.top > vh) endY = vh + 2 * cell - nr.top;
        else if (nr.bottom < 0) endY = -nr.height - 2 * cell - nr.top;

        if (id === flipId) {
          // two faces fly together: the old card turns away, the new one turns in
          const face = o.clone.querySelector<HTMLElement>("[data-morph]") ?? o.clone;
          gsap.set([morph, face], { transformPerspective: 1600, backfaceVisibility: "hidden" });
          tl.fromTo(morph, { x: or.left - nr.left, y: oy - nr.top, width: or.width, height: or.height, rotationX: -180 }, { x: 0, y: endY, width: nr.width, height: nr.height, rotationX: 0, duration: 1, ease: FLIGHT }, 0);
          tl.fromTo(face, { x: 0, y: 0, rotationX: 0 }, { x: nr.left - or.left, y: nr.top + endY - oy, width: nr.width, height: nr.height, rotationX: 180, duration: 1, ease: FLIGHT }, 0);
          el.style.zIndex = "60";
          tl.add(() => void (el.style.zIndex = ""), 1);
        } else {
          o.clone.style.visibility = "hidden";
          tl.fromTo(morph, { x: or.left - nr.left, y: oy - nr.top, width: or.width, height: or.height }, { x: 0, y: endY, width: nr.width, height: nr.height }, 0);
        }
        return;
      }
      if (off(nr)) return;
      const from = nr.left + nr.width / 2 < vw / 2 ? -nr.right : vw - nr.left;
      tl.fromTo(morph, { x: from }, { x: 0 }, 0);
    });

    old.forEach((o, id) => {
      if (matched.has(id) || off(o.rect)) return;
      const r = o.rect;
      const to = r.left + r.width / 2 < vw / 2 ? -(r.right + vw * 0.1) : vw - r.left + vw * 0.1;
      tl.to(o.clone, { x: to }, 0);
    });
  }, [path]);

  return null;
}
