import { site } from "@/content/site";
import { Board } from "@/components/board/Board";
import { toItems } from "@/components/cards/Cards";

export default function Studio() {
  const page = site.pages.studio;
  return (
    <main id="main" tabIndex={-1}>
      <Board path={page.path} items={toItems(page.blocks)} />
    </main>
  );
}
