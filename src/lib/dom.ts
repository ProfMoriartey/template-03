/**
 * Next keeps recently visited pages mounted but hidden, so there can be several <main> elements.
 * These always return the one on screen.
 */
const shown = (el: Element) => el.getClientRects().length > 0;

export const activeMain = () => ([...document.querySelectorAll("main")].find(shown) as HTMLElement | undefined) ?? null;

export const activeFrame = () => (activeMain()?.querySelector("[data-board-frame]") as HTMLElement | null) ?? null;
