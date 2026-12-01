"use client";

import { useLayoutEffect, type CSSProperties } from "react";
import { setPath, syncPage } from "@/lib/arrange";
import { Widget, type BoardItem } from "./Widget";
import s from "./Board.module.css";

/** A page: one board of cards. Rows are counted from the cards, plus two empty rows at the bottom. */
export function Board({ path, items }: { path: string; items: BoardItem[] }) {
  // Set before the cards' layout effects run (children run first), so they read this page's transforms
  setPath(path);
  useLayoutEffect(() => {
    setPath(path);
    syncPage();
  }, [path]);

  const rowsLg = Math.max(...items.map((i) => i.lg[1] + i.lg[3] - 1)) + 2;
  // phones get extra rows at the bottom so the fixed switch never covers the footer
  const rowsSm = Math.max(...items.map((i) => i.sm[1] + i.sm[3] - 1)) + 9;

  return (
    <div className={s.frame} data-board-frame="" data-shake="">
      <p id="arrange-help" className="sr-only">
        Arrow keys move the card, Shift for bigger steps. [ and ] turn it, + and − resize it.
      </p>
      <div className={s.board} style={{ "--rows-lg": rowsLg, "--rows-sm": rowsSm } as CSSProperties}>
        {items.map((item) => (
          <Widget key={item.id} item={item} path={path} />
        ))}
      </div>
    </div>
  );
}
