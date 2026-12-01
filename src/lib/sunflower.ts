/**
 * The sunflower head: the ball in the Arrange switch and every flower in the physics layer.
 * An SVG string so it can be stamped into plain DOM elements without React.
 * Light stays at the top left while the flower spins, because the shading is a separate, non-rotating layer.
 * Written by Chrollo.
 */

const petals = (count: number, dist: number, rx: number, ry: number, offset: number, fill: string) => {
  let out = "";
  for (let i = 0; i < count; i++) {
    const a = (i / count) * 360 + offset;
    out += `<ellipse cx="0" cy="-${dist}" rx="${rx}" ry="${ry}" transform="rotate(${a.toFixed(1)})" fill="${fill}"/>`;
  }
  return out;
};

const seeds = (() => {
  let out = "";
  const n = 70;
  for (let i = 0; i < n; i++) {
    const r = 18.5 * Math.sqrt(i / n);
    const a = i * 2.39996;
    out += `<circle cx="${(Math.cos(a) * r).toFixed(2)}" cy="${(Math.sin(a) * r).toFixed(2)}" r="1.25" fill="#2a170b" opacity="0.75"/>`;
  }
  return out;
})();

let uid = 0;

/** The head, drawn in a −50…50 box. Pass a fresh id prefix per instance so gradient ids never clash. */
export function sunflowerSVG(prefix = `sf${uid++}`) {
  return `<svg viewBox="-50 -50 100 100" width="100%" height="100%" aria-hidden="true" focusable="false">
<defs>
<linearGradient id="${prefix}p" x1="0" y1="-48" x2="0" y2="-14" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#ffd84a"/><stop offset="0.7" stop-color="#f4b21b"/><stop offset="1" stop-color="#c97a10"/></linearGradient>
<linearGradient id="${prefix}q" x1="0" y1="-44" x2="0" y2="-14" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#f6c02a"/><stop offset="1" stop-color="#b8680c"/></linearGradient>
<radialGradient id="${prefix}d" cx="-0.25" cy="-0.3" r="1"><stop offset="0" stop-color="#8a5a2b"/><stop offset="0.6" stop-color="#4b2a12"/><stop offset="1" stop-color="#2b170a"/></radialGradient>
</defs>
<g>${petals(16, 31, 7.6, 16.5, 11.25, `url(#${prefix}q)`)}${petals(16, 31, 7.2, 17.5, 0, `url(#${prefix}p)`)}</g>
<circle r="20.5" fill="url(#${prefix}d)"/>${seeds}
</svg>`;
}

/** The light that does not spin: a highlight at the top left and shade at the bottom right. */
export const SUN_SHADE =
  "radial-gradient(circle at 32% 28%, rgb(255 250 220 / 0.38), rgb(255 250 220 / 0) 42%), radial-gradient(circle at 70% 76%, rgb(60 25 10 / 0.28), rgb(60 25 10 / 0) 55%)";
