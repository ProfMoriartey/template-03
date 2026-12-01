"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { lastLink, setEditing } from "@/lib/arrange";
import { blast } from "@/lib/blast";
import { site } from "@/content/site";
import s from "./Cards.module.css";

/** Turns on Arrange mode from inside a card. */
export function ArrangeButton({ label }: { label: string }) {
  return (
    <button type="button" className={s.button} onClick={() => setEditing(true)}>
      {label}
    </button>
  );
}

const noop = () => () => {};

/** Opening hours with today in bold (worked out in the browser, so the static page stays the same). */
export function HoursList() {
  const today = useSyncExternalStore(
    noop,
    () => (new Date().getDay() + 6) % 7,
    () => -1,
  );
  return (
    <dl className={s.list}>
      {site.hours.days.map((d, i) => (
        <div key={d.label} className={`${s.row} ${i === today ? s.today : ""}`}>
          <dt>{d.label}</dt>
          <dd>{d.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** "Do not press". Pressing it sets off a blast centred on the button (see lib/blast.ts). */
export function DangerButton() {
  const btn = useRef<HTMLButtonElement>(null);
  const [pressed, setPressed] = useState(false);
  const timer = useRef(0);

  useEffect(() => () => clearTimeout(timer.current), []);

  const fire = () => {
    const el = btn.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    blast(r.left + r.width / 2 + window.scrollX, r.top + r.height / 2 + window.scrollY, el);
    setPressed(true);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setPressed(false), 700);
  };

  return (
    <div className={s.danger}>
      <button ref={btn} type="button" className={s.dangerButton} onClick={fire} aria-describedby="danger-note" data-round="">
        <span aria-live="polite">{pressed ? site.danger.pressed : site.danger.label}</span>
      </button>
      <p id="danger-note" className={`${s.dangerNote} sr-only`}>
        {site.danger.note}
      </p>
    </div>
  );
}

/** The enquiry form. It fills in a saved arrangement link and the arrangement you came from. */
export function EnquiryForm() {
  const f = site.form.fields;
  const [sent, setSent] = useState(false);
  const linkRef = useRef<HTMLInputElement>(null);
  const msgRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const link = params.get("link") || lastLink();
    if (link && linkRef.current && !linkRef.current.value) linkRef.current.value = link;
    const forSlug = params.get("for");
    const arr = forSlug ? site.arrangements.find((a) => a.slug === forSlug) : null;
    if (arr && msgRef.current && !msgRef.current.value) msgRef.current.value = `I would like the ${arr.name} (${arr.type.toLowerCase()}).`;
  }, []);

  if (sent) return <p className={s.sent}>{site.form.sent}</p>;

  return (
    <form
      className={s.form}
      onSubmit={(e) => {
        e.preventDefault();
        setSent(true);
      }}
    >
      <div className={s.field}>
        <label htmlFor="f-name">{f.name}</label>
        <input id="f-name" name="name" className={s.input} required autoComplete="name" />
      </div>
      <div className={s.field}>
        <label htmlFor="f-email">{f.email}</label>
        <input id="f-email" name="email" type="email" className={s.input} required autoComplete="email" />
      </div>
      <div className={s.field}>
        <label htmlFor="f-date">{f.date}</label>
        <input id="f-date" name="date" type="date" className={s.input} />
      </div>
      <div className={s.field}>
        <label htmlFor="f-kind">{f.kind}</label>
        <select id="f-kind" name="kind" className={s.input}>
          {f.kinds.map((k) => (
            <option key={k}>{k}</option>
          ))}
        </select>
      </div>
      <div className={s.field}>
        <label htmlFor="f-msg">{f.message}</label>
        <textarea id="f-msg" name="message" ref={msgRef} className={s.input} />
      </div>
      <div className={s.field}>
        <label htmlFor="f-link">{f.link}</label>
        <input id="f-link" name="link" ref={linkRef} className={s.input} inputMode="url" />
        <span className={s.hint}>{f.linkHint}</span>
      </div>
      <button type="submit" className={s.button}>
        {site.form.submit}
      </button>
    </form>
  );
}
