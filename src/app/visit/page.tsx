import type { Metadata } from "next";
import { site } from "@/content/site";
import { Board } from "@/components/board/Board";
import { toItems } from "@/components/cards/Cards";

export const metadata: Metadata = { title: site.pages.visit.title };

export default function Visit() {
  const page = site.pages.visit;
  return (
    <main id="main" tabIndex={-1}>
      <Board path={page.path} items={toItems(page.blocks)} />
    </main>
  );
}
