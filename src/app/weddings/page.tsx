import type { Metadata } from "next";
import { site } from "@/content/site";
import { Board } from "@/components/board/Board";
import { toItems } from "@/components/cards/Cards";

export const metadata: Metadata = { title: site.pages.weddings.title };

export default function Weddings() {
  const page = site.pages.weddings;
  return (
    <main id="main" tabIndex={-1}>
      <Board path={page.path} items={toItems(page.blocks)} />
    </main>
  );
}
