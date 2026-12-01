import type { ReactNode } from "react";
import { arrangementBySlug, site, type Arrangement, type Block, type Tone } from "@/content/site";
import type { BoardItem } from "@/components/board/Widget";
import { Photo } from "@/components/media/Photo";
import { InfoNote } from "./InfoNote";
import { ArrangeButton, DangerButton, EnquiryForm, HoursList } from "./Interactive";
import s from "./Cards.module.css";

const tone = (t: Tone | undefined) => s[`tone-${t ?? "card"}`];

function Card({ t, className = "", children, id }: { t?: Tone; className?: string; children: ReactNode; id?: string }) {
  return (
    <div id={id} className={`${s.card} ${tone(t)} ${className}`}>
      {children}
    </div>
  );
}

/** One arrangement as a card: the picture links to its page, the "i" opens a note with the stems and price. */
export function ArrangementCard({ a, priority = false }: { a: Arrangement; priority?: boolean }) {
  return (
    <div className={`${s.card} ${s.arr}`}>
      <a className={s.arrLink} href={`/arrangements/${a.slug}`} data-flip="">
        <Photo media={a.media} sizes="40vw" priority={priority} />
        <span className={s.arrName}>{a.name}</span>
      </a>
      <InfoNote label={a.name}>
        <p>
          <strong>{a.name}</strong> · {a.type}
        </p>
        <p>{a.summary}</p>
        <div className={s.tags}>
          <span className={s.tag}>from {a.from}</span>
          <span className={s.tag}>{a.season}</span>
        </div>
      </InfoNote>
    </div>
  );
}

function Heading({ level, className, children, hitbox }: { level: 1 | 2; className: string; children: ReactNode; hitbox?: boolean }) {
  const h = hitbox ? { "data-hitbox": "" } : {};
  return level === 1 ? (
    <h1 className={className} {...h}>
      {children}
    </h1>
  ) : (
    <h2 className={className} {...h}>
      {children}
    </h2>
  );
}

export function Footer() {
  return (
    <footer className={s.footer}>
      <span>{site.footer.copyright}</span>
      <nav aria-label="Footer">
        {site.footer.links.map((l) => (
          <a key={l.label} href={l.href}>
            {l.label}
          </a>
        ))}
      </nav>
      <span className={s.credit}>{site.footer.credit}</span>
    </footer>
  );
}

function render(b: Block, level: 1 | 2): { node: ReactNode; label: string; editable?: boolean } {
  switch (b.kind) {
    case "arrangement": {
      const a = arrangementBySlug(b.slug);
      if (!a) return { node: null, label: b.slug };
      return { node: <ArrangementCard a={a} />, label: a.name };
    }
    case "text":
      return {
        label: b.title ?? b.eyebrow ?? "text",
        node: (
          <Card t={b.tone}>
            {b.eyebrow && <p className={s.eyebrow}>{b.eyebrow}</p>}
            {b.title && (
              <Heading level={level} className={`${s.display} ${s[b.size]}`} hitbox={b.tone === "ground"}>
                {b.title}
              </Heading>
            )}
            {b.body && (
              <p className={`${s.body} ${b.size !== "m" ? s.bodyLarge : ""}`} data-hitbox={b.tone === "ground" ? "" : undefined}>
                {b.body}
              </p>
            )}
            {b.link && (
              <a className={`${s.link} ${s.push}`} href={b.link.href}>
                {b.link.label}
              </a>
            )}
          </Card>
        ),
      };
    case "list":
      return {
        label: b.title,
        node: (
          <Card t={b.tone}>
            <h2 className={`${s.display} ${s.m}`}>{b.title}</h2>
            <dl className={s.list}>
              {b.items.map((it) => (
                <div key={it.label} className={s.row}>
                  <dt>{it.label}</dt>
                  {it.value && <dd>{it.value}</dd>}
                </div>
              ))}
            </dl>
            {b.note && <p className={`${s.note} ${s.push}`}>{b.note}</p>}
          </Card>
        ),
      };
    case "photo":
      return {
        label: b.caption ?? b.media.alt,
        node: (
          <Card t={b.tone} className={s.photoCard}>
            <figure>
              <div className={s.photoFill}>
                <Photo media={b.media} sizes="40vw" />
              </div>
              {b.caption && <figcaption className={s.caption}>{b.caption}</figcaption>}
            </figure>
          </Card>
        ),
      };
    case "quote":
      return {
        label: `Quote from ${b.by}`,
        node: (
          <Card t={b.tone}>
            <figure className={s.quote}>
              <blockquote>“{b.quote}”</blockquote>
              <figcaption>{b.by}</figcaption>
            </figure>
          </Card>
        ),
      };
    case "price":
      return {
        label: b.title,
        node: (
          <Card t={b.tone}>
            <h2 className={`${s.display} ${s.m}`}>{b.title}</h2>
            <p className={s.from}>{b.from}</p>
            <p className={`${s.body} ${s.note}`}>{b.body}</p>
            <ul className={`${s.ticks} ${s.push}`}>
              {b.items.map((i) => (
                <li key={i}>{i}</li>
              ))}
            </ul>
          </Card>
        ),
      };
    case "step":
      return {
        label: b.title,
        node: (
          <Card t={b.tone}>
            <p className={s.eyebrow}>{b.step}</p>
            <h2 className={`${s.display} ${s.m}`}>{b.title}</h2>
            <p className={`${s.body} ${s.note}`} style={{ fontSize: "var(--fs-s)" }}>
              {b.body}
            </p>
            {b.arrange && site.arrange.enabled && (
              <div className={s.push}>
                <ArrangeButton label={b.arrange} />
              </div>
            )}
          </Card>
        ),
      };
    case "cta":
      return {
        label: b.title,
        node: (
          <Card t={b.tone}>
            <h2 className={`${s.display} ${s.m}`}>{b.title}</h2>
            <p className={s.body} style={{ fontSize: "var(--fs-s)" }}>
              {b.body}
            </p>
            <div className={s.push}>
              {b.link && (
                <a className={s.button} href={b.link.href}>
                  {b.link.label}
                </a>
              )}
              {b.arrange && site.arrange.enabled && <ArrangeButton label={b.arrange} />}
            </div>
          </Card>
        ),
      };
    case "hours":
      return {
        label: site.hours.title,
        node: (
          <Card t="card">
            <h2 className={`${s.display} ${s.m}`}>{site.hours.title}</h2>
            <HoursList />
            <p className={`${s.note} ${s.push}`}>{site.hours.note}</p>
          </Card>
        ),
      };
    case "danger":
      return { label: site.danger.label, editable: false, node: <DangerButton /> };
    case "map":
      return {
        label: "Map",
        node: (
          <Card className={s.photoCard}>
            <Photo media={{ type: "scene", scene: "map", alt: `Map: ${site.mapLabel}` }} sizes="50vw" />
            <span className={s.mapLabel}>{site.mapLabel}</span>
          </Card>
        ),
      };
    case "form":
      return {
        label: site.form.title,
        node: (
          <Card t="card" id={site.form.id}>
            <h2 className={`${s.display} ${s.m}`}>{site.form.title}</h2>
            <EnquiryForm />
          </Card>
        ),
      };
    case "contact":
      return {
        label: site.contact.title,
        node: (
          <Card t="stem">
            <h2 className={`${s.display} ${s.m}`}>{site.contact.title}</h2>
            <p className={s.note}>{site.contact.phoneLabel}</p>
            <a className={s.big} href={`tel:${site.phone.replace(/\s/g, "")}`}>
              {site.phone}
            </a>
            <p className={s.note}>{site.contact.emailLabel}</p>
            <a className={s.big} href={`mailto:${site.email}`}>
              {site.email}
            </a>
            <p className={`${s.note} ${s.push}`}>{site.contact.replyNote}</p>
          </Card>
        ),
      };
    case "faq":
      return {
        label: b.title,
        node: (
          <Card t="card" className={s.faq} id="faq">
            <h2 className={`${s.display} ${s.m}`}>{b.title}</h2>
            <div data-lenis-prevent="">
              {b.items.map((it) => (
                <details key={it.q}>
                  <summary>{it.q}</summary>
                  <p>{it.a}</p>
                </details>
              ))}
            </div>
          </Card>
        ),
      };
    case "footer":
      return { label: "Footer", node: <Footer /> };
  }
}

/** Turns a page's blocks from site.ts into board items. The first text block on a page is its h1. */
export function toItems(blocks: Block[]): BoardItem[] {
  let h1Done = false;
  return blocks.map((b) => {
    let level: 1 | 2 = 2;
    if (!h1Done && b.kind === "text" && b.title) {
      level = 1;
      h1Done = true;
    }
    const r = render(b, level);
    return { id: b.id, lg: b.lg, sm: b.sm, z: b.z, label: r.label, editable: r.editable, node: r.node };
  });
}

export { Card, tone };
export const cardStyles = s;
