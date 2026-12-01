"use client";

/**
 * The "Arrange" state: edit mode on or off, every card's free transform per page, the
 * share-link format, reset, and a small event bus the header, cards, physics and blast talk through.
 * Plain module state (not React state) so dragging never re-renders React.
 * Written by Chrollo.
 */
import { gsap, SPRING, prefersReducedMotion } from "@/lib/gsap";

/** A card's offset from its grid slot. x and y are in % of the board width (cqw), so a layout holds at any width. */
export type Free = { x: number; y: number; r: number; s: number; z: number };

export const IDENTITY: Free = { x: 0, y: 0, r: 0, s: 1, z: 0 };

export const isIdentity = (f: Free) => Math.abs(f.x) < 0.01 && Math.abs(f.y) < 0.01 && Math.abs(f.r) < 0.05 && Math.abs(f.s - 1) < 0.002;

export type WidgetHandle = {
  id: string;
  label: string;
  editable: boolean;
  /** The grid slot (carries the translate) */
  el: HTMLElement;
  /** The card itself (carries rotate and scale) */
  inner: HTMLElement;
  apply: (f: Free) => void;
};

type UiState = { editing: boolean; edited: boolean; active: string | null };

type Events = {
  /** A sunflower to drop into the physics layer, in page pixels and px/s */
  spawn: { x: number; y: number; vx: number; vy: number; spin?: number };
  /** The "do not press" button, at a page position */
  blast: { x: number; y: number };
  /** Cards moved (physics re-reads hitboxes) */
  moved: void;
  /** The page is about to change */
  leave: void;
  /** A sunflower was thrown by hand (hides the hint for good) */
  thrown: void;
};

/* ─────────── Event bus ─────────── */

const handlers = new Map<keyof Events, Set<(p: never) => void>>();

export function on<K extends keyof Events>(name: K, fn: (payload: Events[K]) => void) {
  if (!handlers.has(name)) handlers.set(name, new Set());
  handlers.get(name)!.add(fn as (p: never) => void);
  return () => handlers.get(name)!.delete(fn as (p: never) => void);
}

export function emit<K extends keyof Events>(name: K, ...payload: Events[K] extends void ? [] : [Events[K]]) {
  handlers.get(name)?.forEach((fn) => (fn as (p: Events[K]) => void)(payload[0] as Events[K]));
}

/* ─────────── UI state (React reads this with useSyncExternalStore) ─────────── */

let ui: UiState = { editing: false, edited: false, active: null };
const uiListeners = new Set<() => void>();

const setUi = (patch: Partial<UiState>) => {
  const next = { ...ui, ...patch };
  if (next.editing === ui.editing && next.edited === ui.edited && next.active === ui.active) return;
  ui = next;
  uiListeners.forEach((l) => l());
};

export const subscribeUi = (l: () => void) => {
  uiListeners.add(l);
  return () => uiListeners.delete(l);
};
export const getUi = () => ui;
const SERVER_UI: UiState = { editing: false, edited: false, active: null };
export const getServerUi = () => SERVER_UI;

/* ─────────── Per-page transforms ─────────── */

let path = "/";
const pages = new Map<string, Map<string, Free>>();
const loadedFromUrl = new Set<string>();
const registry = new Map<string, WidgetHandle>();
let zTop = 10;

const pageMap = (p = path) => {
  if (!pages.has(p)) pages.set(p, new Map());
  return pages.get(p)!;
};

/**
 * Called by each board while it renders, before its cards' effects read their transforms.
 * Only touches module state (no listeners), so it is safe during render.
 */
export function setPath(p: string) {
  if (typeof window === "undefined") return;
  path = p;
  if (!loadedFromUrl.has(p)) {
    loadedFromUrl.add(p);
    const code = new URLSearchParams(window.location.search).get("arrangement");
    if (code) decode(code, p);
  }
}

/** Called by the board after it mounts: updates the header's reset button for this page. */
export function syncPage() {
  setUi({ edited: [...pageMap().values()].some((f) => !isIdentity(f)), active: null });
}

export const getPath = () => path;

export function getFree(id: string): Free {
  return pageMap().get(id) ?? IDENTITY;
}

export function setFree(id: string, f: Free, opts: { silent?: boolean } = {}) {
  pageMap().set(id, f);
  registry.get(id)?.apply(f);
  if (!opts.silent) {
    if (!isIdentity(f)) setUi({ edited: true });
    emit("moved");
  }
}

export function register(h: WidgetHandle) {
  registry.set(h.id, h);
  const f = getFree(h.id);
  if (f.z) {
    zTop = Math.max(zTop, f.z);
  }
  h.apply(f);
  return () => {
    if (registry.get(h.id) === h) registry.delete(h.id);
  };
}

export const widgets = () => [...registry.values()];
export const widget = (id: string) => registry.get(id);

/** Brings a card to the front and marks it as the one being edited. */
export function activate(id: string) {
  const f = getFree(id);
  zTop += 1;
  setFree(id, { ...f, z: zTop }, { silent: true });
  setUi({ active: id });
}

/* ─────────── Edit mode ─────────── */

export function setEditing(on: boolean) {
  if (on === ui.editing) return;
  setUi({ editing: on, active: on ? ui.active : null });
  document.body.toggleAttribute("data-editing", on);
}

export const toggleEditing = () => setEditing(!ui.editing);

/** Tweens every moved card on this page back to its slot together. */
export function resetPage() {
  const map = pageMap();
  const reduce = prefersReducedMotion();
  map.forEach((from, id) => {
    if (isIdentity(from)) return;
    const proxy = { ...from };
    gsap.to(proxy, {
      x: 0,
      y: 0,
      r: 0,
      s: 1,
      duration: reduce ? 0.25 : 0.8,
      ease: reduce ? "power2.out" : SPRING,
      onUpdate: () => setFree(id, { ...proxy }, { silent: true }),
      onComplete: () => {
        map.delete(id);
        registry.get(id)?.apply(IDENTITY);
        emit("moved");
      },
    });
  });
  setUi({ edited: false, active: null });
}

/* ─────────── Share links ─────────── */

const round = (n: number, d: number) => Number(n.toFixed(d));

/** Encodes this page's moved cards as a short URL-safe string. */
export function encode(p = path) {
  const parts: string[] = [];
  pageMap(p).forEach((f, id) => {
    if (isIdentity(f)) return;
    parts.push(`${id}:${round(f.x, 2)},${round(f.y, 2)},${round(f.r, 1)},${round(f.s, 3)},${f.z | 0}`);
  });
  const raw = parts.join(";");
  return btoa(unescape(encodeURIComponent(raw))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function decode(code: string, p: string) {
  try {
    const raw = decodeURIComponent(escape(atob(code.replace(/-/g, "+").replace(/_/g, "/"))));
    const map = pageMap(p);
    raw.split(";").forEach((entry) => {
      const [id, nums] = entry.split(":");
      if (!id || !nums) return;
      const [x, y, r, s, z] = nums.split(",").map(Number);
      if ([x, y, r, s].some((n) => !Number.isFinite(n))) return;
      map.set(id, { x, y, r, s: Math.min(4, Math.max(0.2, s)), z: Number.isFinite(z) ? z : 0 });
      zTop = Math.max(zTop, z || 0);
    });
  } catch {
    /* a broken link just opens the page as designed */
  }
}

/** The full share link for this page as it looks now. */
export function shareLink(name: string) {
  const url = new URL(window.location.href);
  url.hash = "";
  url.search = "";
  url.searchParams.set("arrangement", encode());
  if (name) url.searchParams.set("name", name);
  return url.toString();
}

const LINK_KEY = "vk-arrangement-link";
export function rememberLink(link: string) {
  try {
    sessionStorage.setItem(LINK_KEY, link);
  } catch {
    /* storage blocked: the form just starts empty */
  }
}
export function lastLink() {
  try {
    return sessionStorage.getItem(LINK_KEY) ?? "";
  } catch {
    return "";
  }
}
