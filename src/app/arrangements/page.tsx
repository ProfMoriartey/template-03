import type { Metadata } from "next";
import { site } from "@/content/site";
import { Board } from "@/components/board/Board";
import { toItems } from "@/components/cards/Cards";

export const metadata: Metadata = { title: site.pages.arrangements.title };

export default function Arrangements() {
  const page = site.pages.arrangements;
  return (
    <main id="main" tabIndex={-1}>
      <Board path={page.path} items={toItems(page.blocks)} />
    </main>
  );
}
