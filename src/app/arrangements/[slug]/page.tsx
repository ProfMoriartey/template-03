import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { arrangementBySlug, site } from "@/content/site";
import { Board } from "@/components/board/Board";
import { ArrangementCard, Card, cardStyles as s, Footer } from "@/components/cards/Cards";
import { Photo } from "@/components/media/Photo";
import type { BoardItem } from "@/components/board/Widget";

/** Every arrangement is prerendered from site.ts, so the page may wait for its slug. */
export const instant = false;

export function generateStaticParams() {
  return site.arrangements.map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({ params }: PageProps<"/arrangements/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const a = arrangementBySlug(slug);
  return a ? { title: a.name, description: a.summary } : {};
}

/** An arrangement's own page. The picture keeps the card's id, so it flies in from the list. */
export default async function ArrangementPage({ params }: PageProps<"/arrangements/[slug]">) {
  const { slug } = await params;
  const a = arrangementBySlug(slug);
  if (!a) notFound();
  const all = site.arrangements;
  const next = all[(all.indexOf(a) + 1) % all.length];
  const d = site.detail;
  const L = d.labels;

  const items: BoardItem[] = [
    {
      id: `arr-${a.slug}`,
      ...d.media,
      label: a.name,
      node: (
        <Card className={s.photoCard}>
          <Photo media={a.media} sizes="60vw" priority />
        </Card>
      ),
    },
    {
      id: "detail-title",
      ...d.title,
      label: a.name,
      node: (
        <Card t="ground">
          <p className={s.eyebrow}>{a.type}</p>
          <h1 className={`${s.display} ${s.xl}`}>{a.name}</h1>
          <p className={`${s.body} ${s.bodyLarge}`}>{a.description}</p>
        </Card>
      ),
    },
    {
      id: "detail-stems",
      ...d.stems,
      label: L.stems,
      node: (
        <Card t="stem">
          <h2 className={`${s.display} ${s.m}`}>{L.stems}</h2>
          <dl className={s.list}>
            {a.stems.map((st) => (
              <div key={st} className={s.row}>
                <dt>{st}</dt>
              </div>
            ))}
            <div className={s.row}>
              <dt>{L.season}</dt>
              <dd>{a.season}</dd>
            </div>
          </dl>
        </Card>
      ),
    },
    {
      id: "detail-sizes",
      ...d.sizes,
      label: L.sizes,
      node: (
        <Card t="card">
          <h2 className={`${s.display} ${s.m}`}>{L.sizes}</h2>
          <div className={s.sizes}>
            {a.sizes.map((z) => (
              <div key={z.label} className={s.size}>
                <span>{z.label}</span>
                <strong>{z.price}</strong>
                <span>{z.note}</span>
              </div>
            ))}
          </div>
          <p className={`${s.note} ${s.push}`}>{L.delivery}</p>
        </Card>
      ),
    },
    {
      id: "detail-enquire",
      ...d.enquire,
      label: L.enquireTitle,
      node: (
        <Card t="edit">
          <h2 className={`${s.display} ${s.m}`}>{L.enquireTitle}</h2>
          <p className={s.body} style={{ fontSize: "var(--fs-s)" }}>
            {L.enquireBody}
          </p>
          <a className={`${s.button} ${s.push}`} href={`/visit?for=${a.slug}#enquire`}>
            {L.enquireLink}
          </a>
        </Card>
      ),
    },
    { id: `arr-${next.slug}`, ...d.next, label: `${L.next}: ${next.name}`, node: <ArrangementCard a={next} /> },
    { id: "footer", ...d.footer, label: "Footer", node: <Footer /> },
  ];

  return (
    <main id="main" tabIndex={-1}>
      <Board path={`/arrangements/${a.slug}`} items={items} />
    </main>
  );
}
