"use client";

import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { getServerUi, getUi, rememberLink, resetPage, shareLink, subscribeUi } from "@/lib/arrange";
import { gsap, prefersReducedMotion, SPRING } from "@/lib/gsap";
import { site } from "@/content/site";
import { ArrangeSwitch } from "./ArrangeSwitch";
import s from "./Header.module.css";

const isDetail = (p: string) => p.startsWith("/arrangements/");
const currentHref = (p: string) => {
  if (p === "/") return "/";
  const hit = site.nav.find((n) => n.href !== "/" && p.startsWith(n.href));
  return hit?.href ?? "";
};

/** Fixed header: the menu pill, the Arrange switch with save and tidy-up, and a close button on arrangement pages. */
export function Header() {
  const path = usePathname();
  const ui = useSyncExternalStore(subscribeUi, getUi, getServerUi);
  const menu = useRef<HTMLDivElement>(null);
  const [tucked, setTucked] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const tools = useRef<HTMLDivElement>(null);
  const close = useRef<HTMLAnchorElement>(null);
  const detail = isDetail(path);
  const active = currentHref(path);

  // the white pill slides under the current page
  useLayoutEffect(() => {
    const m = menu.current;
    if (!m) return;
    const place = () => {
      const link = m.querySelector<HTMLElement>(`[data-href="${active}"]`);
      if (!link) {
        m.style.setProperty("--pill-w", "0px");
        return;
      }
      m.style.setProperty("--pill-x", `${link.offsetLeft}px`);
      m.style.setProperty("--pill-w", `${link.offsetWidth}px`);
    };
    place();
    const ro = new ResizeObserver(place);
    ro.observe(m);
    return () => ro.disconnect();
  }, [active]);

  // phones: the menu tucks into a dot while scrolling down
  useEffect(() => {
    let lastY = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (Math.abs(y - lastY) < 10) return;
      setTucked(y > lastY && y > 80);
      lastY = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // switch ↔ close button on arrangement pages
  useLayoutEffect(() => {
    const t = tools.current;
    const c = close.current;
    if (!t || !c || prefersReducedMotion()) return;
    if (detail) {
      gsap.fromTo(c, { scale: 0.5, rotate: 20, autoAlpha: 0 }, { scale: 1, rotate: 0, autoAlpha: 1, duration: 0.8, ease: SPRING, delay: 0.25 });
    } else {
      gsap.fromTo(t, { scale: 0.5, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.8, ease: SPRING, delay: 0.25 });
    }
  }, [detail]);

  const save = site.arrange.save;
  const [link, setLink] = useState("");
  const [copied, setCopied] = useState(false);

  return (
    <header className={s.header} data-tucked={tucked ? "" : undefined}>
      <div className={s.inner}>
        <nav className={s.menuWrap} aria-label="Main" onClick={() => setTucked(false)} data-shake="">
          <div ref={menu} className={s.menu}>
            <span className={s.pill} aria-hidden="true" />
            {site.nav.map((n) => (
              <a key={n.href} href={n.href} className={s.link} data-href={n.href} aria-current={n.href === active ? "page" : undefined}>
                {n.label}
              </a>
            ))}
          </div>
        </nav>

        {detail ? (
          <a ref={close} href="/arrangements" className={s.close} aria-label={site.arrange.close} data-restore-scroll="" data-shake="">
            <span aria-hidden="true">✕</span>
          </a>
        ) : (
          <div ref={tools} className={s.tools} data-shake="">
            <button
              type="button"
              className={`${s.icon} ${s.side} ${s.save}`}
              data-show={ui.editing || ui.edited ? "" : undefined}
              aria-label={save.button}
              title={save.button}
              onClick={() => {
                setLink("");
                setCopied(false);
                dialog.current?.showModal();
              }}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M7 4h10v16l-5-4-5 4z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
              </svg>
            </button>
            <ArrangeSwitch />
            <button type="button" className={`${s.icon} ${s.side} ${s.tidy}`} data-show={ui.edited ? "" : undefined} aria-label={site.arrange.reset} title={site.arrange.reset} onClick={resetPage}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M5 12a7 7 0 1 0 2.1-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                <path d="M4 3v5h5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </div>
        )}
      </div>

      <dialog ref={dialog} className={s.dialog} aria-labelledby="save-title" onClose={() => setLink("")}>
        <h2 id="save-title" className={s.dialogTitle}>
          {save.title}
        </h2>
        <p className={s.dialogBody}>{save.body}</p>
        {!link ? (
          <form
            className={s.dialogForm}
            onSubmit={(e) => {
              e.preventDefault();
              const name = new FormData(e.currentTarget).get("name")?.toString().trim() ?? "";
              const l = shareLink(name);
              rememberLink(l);
              setLink(l);
            }}
          >
            <label className="sr-only" htmlFor="save-name">
              {save.placeholder}
            </label>
            <input id="save-name" name="name" className={s.dialogInput} placeholder={save.placeholder} required minLength={2} maxLength={50} autoComplete="off" />
            <button type="submit" className={s.dialogButton}>
              {save.submit}
            </button>
          </form>
        ) : (
          <div className={s.dialogForm}>
            <label className={s.dialogLabel} htmlFor="save-link">
              {save.done}
            </label>
            <input id="save-link" className={s.dialogInput} value={link} readOnly onFocus={(e) => e.currentTarget.select()} />
            <div className={s.dialogRow}>
              <button
                type="button"
                className={s.dialogButton}
                onClick={() => {
                  navigator.clipboard?.writeText(link).then(
                    () => setCopied(true),
                    () => (document.getElementById("save-link") as HTMLInputElement | null)?.select(),
                  );
                }}
              >
                {copied ? save.copied : save.copy}
              </button>
              <a className={s.dialogLink} href={`${save.send.href.split("#")[0]}?link=${encodeURIComponent(link)}#enquire`} onClick={() => dialog.current?.close()}>
                {save.send.label}
              </a>
            </div>
          </div>
        )}
        <button type="button" className={s.dialogClose} aria-label={save.close} onClick={() => dialog.current?.close()}>
          ✕
        </button>
      </dialog>
    </header>
  );
}
