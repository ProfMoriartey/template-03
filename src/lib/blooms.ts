/**
 * Built-in placeholder photos, drawn in code: flowers with a real light source.
 * Light comes from the top left. Every bloom sits on a dome (a bouquet, a vase arrangement, an arch),
 * so petals that face the light are brighter, blooms at the edge are smaller, turned and darker,
 * rings of petals shade the ring below, and every object casts a soft shadow on the table or wall.
 * Swap any slot for a real photo in src/content/site.ts.
 * Written by Chrollo.
 */
import type { FlowerPalette, SceneName } from "@/content/site";

type Ctx = CanvasRenderingContext2D;
type RGB = [number, number, number];
type Rand = () => number;

/* ───────────────────────── helpers ───────────────────────── */

function rng(seed: number): Rand {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const hex = (h: string): RGB => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const WHITE: RGB = [255, 255, 255];
const BLACK: RGB = [20, 10, 18];

/** A colour under a light level k: below 1 it darkens (towards a warm dark), above 1 it washes to white. */
function lit(c: RGB, k = 1, a = 1) {
  const v = k <= 1 ? mix(BLACK, c, Math.max(0, k)) : mix(c, WHITE, Math.min(0.85, (k - 1) * 0.9));
  return `rgba(${v[0] | 0},${v[1] | 0},${v[2] | 0},${a})`;
}

/** Light direction in screen space (x right, y down, z towards the viewer). */
const L = (() => {
  const v = [-0.55, -0.62, 0.56];
  const l = Math.hypot(v[0], v[1], v[2]);
  return [v[0] / l, v[1] / l, v[2] / l] as const;
})();
const LIGHT_ANGLE = Math.atan2(L[1], L[0]);

/** Brightness of a surface with normal (nx, ny, nz) */
const shadeOf = (nx: number, ny: number, nz: number, ambient = 0.55, strength = 0.62) =>
  ambient + strength * Math.max(0, nx * L[0] + ny * L[1] + nz * L[2]);

function ellipse(c: Ctx, x: number, y: number, rx: number, ry: number, rot = 0) {
  c.beginPath();
  c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, Math.PI * 2);
}

/** A soft round shadow (no blur filter needed) */
function softShadow(c: Ctx, x: number, y: number, rx: number, ry: number, alpha: number) {
  c.save();
  c.translate(x, y);
  c.scale(1, ry / rx);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, rx);
  g.addColorStop(0, `rgba(40,20,30,${alpha})`);
  g.addColorStop(0.55, `rgba(40,20,30,${alpha * 0.45})`);
  g.addColorStop(1, "rgba(40,20,30,0)");
  c.fillStyle = g;
  c.beginPath();
  c.arc(0, 0, rx, 0, Math.PI * 2);
  c.fill();
  c.restore();
}

/** Draws a group on its own layer, then composites it with a soft cast shadow (light from the top left). */
function withShadow(c: Ctx, draw: (c: Ctx) => void, dx: number, dy: number, blur: number, alpha: number) {
  const off = document.createElement("canvas");
  off.width = c.canvas.width;
  off.height = c.canvas.height;
  const o = off.getContext("2d")!;
  draw(o);
  c.save();
  c.shadowColor = `rgba(45,20,35,${alpha})`;
  c.shadowBlur = blur;
  c.shadowOffsetX = dx;
  c.shadowOffsetY = dy;
  c.drawImage(off, 0, 0);
  c.restore();
}

let grainPattern: CanvasPattern | null = null;
function grain(c: Ctx, W: number, H: number, alpha = 0.06) {
  if (!grainPattern) {
    const g = document.createElement("canvas");
    g.width = g.height = 128;
    const gx = g.getContext("2d")!;
    const img = gx.createImageData(128, 128);
    const r = rng(9);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = (r() * 255) | 0;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
    gx.putImageData(img, 0, 0);
    grainPattern = c.createPattern(g, "repeat");
  }
  if (!grainPattern) return;
  c.save();
  c.globalAlpha = alpha;
  c.globalCompositeOperation = "overlay";
  c.fillStyle = grainPattern;
  c.fillRect(0, 0, W, H);
  c.restore();
}

function vignette(c: Ctx, W: number, H: number, alpha = 0.22) {
  const g = c.createRadialGradient(W * 0.42, H * 0.38, Math.min(W, H) * 0.25, W * 0.5, H * 0.5, Math.hypot(W, H) * 0.62);
  g.addColorStop(0, "rgba(30,12,24,0)");
  g.addColorStop(1, `rgba(30,12,24,${alpha})`);
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);
}

/** Studio backdrop: a wall that curves into the floor, lit from the top left. */
function backdrop(c: Ctx, W: number, H: number, wall: RGB, floor: RGB, horizon = 0.66) {
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, lit(wall, 0.9));
  g.addColorStop(horizon * 0.85, lit(wall, 1.04));
  g.addColorStop(horizon, lit(mix(wall, floor, 0.5), 1.02));
  g.addColorStop(Math.min(1, horizon + 0.12), lit(floor, 1));
  g.addColorStop(1, lit(floor, 0.84));
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);
  const spot = c.createRadialGradient(W * 0.22, H * 0.15, 0, W * 0.22, H * 0.15, Math.max(W, H) * 0.95);
  spot.addColorStop(0, "rgba(255,255,250,0.34)");
  spot.addColorStop(1, "rgba(255,255,250,0)");
  c.fillStyle = spot;
  c.fillRect(0, 0, W, H);
}

/** A flat surface seen from above (paper, table), lit from the top left. */
function surface(c: Ctx, W: number, H: number, base: RGB) {
  const g = c.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, lit(base, 1.08));
  g.addColorStop(1, lit(base, 0.86));
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);
  const spot = c.createRadialGradient(W * 0.2, H * 0.15, 0, W * 0.2, H * 0.15, Math.max(W, H));
  spot.addColorStop(0, "rgba(255,255,250,0.28)");
  spot.addColorStop(1, "rgba(255,255,250,0)");
  c.fillStyle = spot;
  c.fillRect(0, 0, W, H);
}

/* ───────────────────────── palettes ───────────────────────── */

type Kind = "puff" | "daisy" | "sunflower" | "disc" | "spray" | "dahlia" | "straw" | "tail";

type Pal = {
  flowers: RGB[];
  kinds: Kind[];
  filler: RGB;
  leaf: RGB;
  round?: boolean; // eucalyptus-style round leaves
  grass?: RGB;
  wall: RGB;
  floor: RGB;
  paper: RGB;
  vase: RGB;
};

const P = (o: { flowers: string[]; kinds: Kind[]; filler: string; leaf: string; round?: boolean; grass?: string; wall: string; floor: string; paper: string; vase: string }): Pal => ({
  ...o,
  flowers: o.flowers.map(hex),
  filler: hex(o.filler),
  leaf: hex(o.leaf),
  grass: o.grass ? hex(o.grass) : undefined,
  wall: hex(o.wall),
  floor: hex(o.floor),
  paper: hex(o.paper),
  vase: hex(o.vase),
});

const PALETTES: Record<FlowerPalette, Pal> = {
  blush: P({ flowers: ["#f2b8c2", "#fbe2d8", "#e58aa0", "#fff2ea", "#f6c9b9"], kinds: ["puff", "puff", "puff", "spray"], filler: "#fff6f2", leaf: "#7f9c69", wall: "#efe3dc", floor: "#e2cfc3", paper: "#c9a47a", vase: "#e9e3da" }),
  meadow: P({ flowers: ["#f09fbd", "#fff4f1", "#b5a3df", "#e86f9b", "#f7d7e3"], kinds: ["daisy", "daisy", "disc", "spray"], filler: "#fbf8ef", leaf: "#88a663", grass: "#cdbb86", wall: "#e5ecdf", floor: "#d6dcc9", paper: "#c7a074", vase: "#f0ece4" }),
  citrus: P({ flowers: ["#f4bd22", "#f6dc4d", "#f08428", "#ffcf6b"], kinds: ["sunflower", "sunflower", "puff", "spray"], filler: "#f7d84a", leaf: "#6f9a4c", wall: "#e3e9f2", floor: "#cfd6e1", paper: "#c7a074", vase: "#f3efe6" }),
  berry: P({ flowers: ["#7d1d3c", "#4d1633", "#b0395a", "#d79fb2"], kinds: ["dahlia", "dahlia", "puff", "spray"], filler: "#c58aa1", leaf: "#4f513c", wall: "#e9dcd7", floor: "#d6c4bd", paper: "#b98f67", vase: "#2f2430" }),
  white: P({ flowers: ["#fbfaf4", "#f0eee4", "#e9f1e3", "#ffffff"], kinds: ["puff", "puff", "spray", "disc"], filler: "#ffffff", leaf: "#94aa9c", round: true, wall: "#dfe5e2", floor: "#cfd8d4", paper: "#cdb08b", vase: "#eef0ec" }),
  ochre: P({ flowers: ["#d79d58", "#c4683a", "#efe0b8", "#a77b52", "#e7c48c"], kinds: ["straw", "straw", "tail", "spray"], filler: "#e9dcb6", leaf: "#a99a6c", grass: "#e5d5aa", wall: "#ece1cf", floor: "#dccdb6", paper: "#b58c64", vase: "#d9cbb4" }),
  tulip: P({ flowers: ["#f2795e", "#f8c07a", "#ee4f6e", "#f9a28b"], kinds: ["puff"], filler: "#fde9de", leaf: "#6c9c5a", wall: "#f1e7e2", floor: "#e6d6cf", paper: "#efe6dc", vase: "#ede7df" }),
  coral: P({ flowers: ["#f6866b", "#fbb08b", "#ffe0c8", "#e7685a", "#f9c7a8"], kinds: ["puff", "puff", "puff", "spray"], filler: "#fff1e6", leaf: "#789a5c", wall: "#f2e4db", floor: "#e5d2c7", paper: "#c8a37a", vase: "#efe9e0" }),
};

/* ───────────────────────── flowers ───────────────────────── */

type Bloom = { kind: Kind; x: number; y: number; r: number; col: RGB; k: number; tilt: number; rot: number; nz: number };

/** Layered round bloom: peony, rose, ranunculus. Each inner ring sits in the shade of the ring around it. */
function puff(c: Ctx, b: Bloom, rnd: Rand, pointed = false) {
  c.save();
  c.translate(b.x, b.y);
  c.rotate(b.rot);
  c.scale(1, b.tilt);
  const rings = pointed ? 5 : 4;
  for (let i = 0; i < rings; i++) {
    const rr = b.r * (1 - i / (rings + 0.5));
    if (i > 0) {
      const sg = c.createRadialGradient(0, 0, rr * 0.4, 0, 0, rr * 1.08);
      sg.addColorStop(0, "rgba(40,10,25,0.22)");
      sg.addColorStop(1, "rgba(40,10,25,0)");
      c.fillStyle = sg;
      c.beginPath();
      c.arc(0, 0, rr * 1.08, 0, Math.PI * 2);
      c.fill();
    }
    const n = Math.max(5, Math.round((pointed ? 13 : 9) - i * 1.4));
    const off = rnd() * Math.PI;
    for (let j = 0; j < n; j++) {
      const a = off + (j / n) * Math.PI * 2 + (rnd() - 0.5) * 0.25;
      const d = rr * 0.5;
      const px = Math.cos(a) * d;
      const py = Math.sin(a) * d;
      const facing = Math.cos(a + b.rot - LIGHT_ANGLE);
      const kk = b.k * (0.8 + 0.2 * (1 - i / rings)) * (1 + 0.16 * facing);
      const len = rr * (pointed ? 0.62 : 0.56);
      const wid = rr * (pointed ? 0.3 : 0.5);
      const g = c.createRadialGradient(px * 1.35, py * 1.35, 0, px * 0.5, py * 0.5, len * 1.25);
      g.addColorStop(0, lit(b.col, kk * 1.12));
      g.addColorStop(1, lit(b.col, kk * 0.72));
      c.fillStyle = g;
      ellipse(c, px, py, len, wid, a);
      c.fill();
    }
  }
  const core = c.createRadialGradient(-b.r * 0.05, -b.r * 0.05, 0, 0, 0, b.r * 0.2);
  core.addColorStop(0, lit(b.col, b.k * 0.9));
  core.addColorStop(1, lit(b.col, b.k * 0.5));
  c.fillStyle = core;
  c.beginPath();
  c.arc(0, 0, b.r * 0.18, 0, Math.PI * 2);
  c.fill();
  c.restore();
}

/** Flat ring of petals around a disc: cosmos, scabious, sunflower, strawflower. */
function daisy(c: Ctx, b: Bloom, rnd: Rand, o: { petals: number; len: number; wid: number; disc: number; discCol: RGB; seeds?: boolean; layers?: number }) {
  c.save();
  c.translate(b.x, b.y);
  c.rotate(b.rot);
  c.scale(1, b.tilt);
  const layers = o.layers ?? 1;
  for (let l = 0; l < layers; l++) {
    const n = o.petals;
    const off = rnd() * 6 + (l * Math.PI) / n;
    const scale = 1 - l * 0.22;
    for (let j = 0; j < n; j++) {
      const a = off + (j / n) * Math.PI * 2 + (rnd() - 0.5) * 0.12;
      const len = b.r * o.len * scale * (0.88 + rnd() * 0.24);
      const wid = b.r * o.wid * scale;
      const facing = Math.cos(a + b.rot - LIGHT_ANGLE);
      const kk = b.k * (1 + 0.14 * facing) * (1 - l * 0.12);
      const cx = Math.cos(a) * (b.r * o.disc * 0.8 + len / 2);
      const cy = Math.sin(a) * (b.r * o.disc * 0.8 + len / 2);
      const g = c.createLinearGradient(0, 0, Math.cos(a) * (len + b.r * o.disc), Math.sin(a) * (len + b.r * o.disc));
      g.addColorStop(0, lit(b.col, kk * 0.62));
      g.addColorStop(0.45, lit(b.col, kk * 0.98));
      g.addColorStop(1, lit(b.col, kk * 1.1));
      c.fillStyle = g;
      ellipse(c, cx, cy, len / 2, wid / 2, a);
      c.fill();
    }
  }
  const dr = b.r * o.disc;
  const dg = c.createRadialGradient(-dr * 0.35, -dr * 0.35, 0, 0, 0, dr * 1.05);
  dg.addColorStop(0, lit(o.discCol, b.k * 1.2));
  dg.addColorStop(1, lit(o.discCol, b.k * 0.6));
  c.fillStyle = dg;
  c.beginPath();
  c.arc(0, 0, dr, 0, Math.PI * 2);
  c.fill();
  if (o.seeds) {
    const count = Math.max(20, Math.round(dr * 1.4));
    for (let i = 0; i < count; i++) {
      const rr = dr * 0.92 * Math.sqrt(i / count);
      const a = i * 2.39996;
      const x = Math.cos(a) * rr;
      const y = Math.sin(a) * rr;
      const kk = b.k * (0.55 + 0.5 * (1 - (x * L[0] + y * L[1]) / dr) * 0.5);
      c.fillStyle = lit(o.discCol, kk * 0.75);
      c.beginPath();
      c.arc(x, y, Math.max(0.6, dr * 0.06), 0, Math.PI * 2);
      c.fill();
    }
  }
  c.restore();
}

/** Clusters of tiny florets: gypsophila, wild carrot, mimosa, smoke bush. Each floret is a lit sphere. */
function spray(c: Ctx, x: number, y: number, R: number, col: RGB, k: number, rnd: Rand, count = 26) {
  for (let i = 0; i < count; i++) {
    const a = rnd() * Math.PI * 2;
    const d = Math.sqrt(rnd()) * R;
    const px = x + Math.cos(a) * d;
    const py = y + Math.sin(a) * d * 0.8;
    const r = R * (0.07 + rnd() * 0.07);
    const kk = k * (0.85 + rnd() * 0.3);
    const g = c.createRadialGradient(px + r * L[0] * 0.6, py + r * L[1] * 0.6, 0, px, py, r);
    g.addColorStop(0, lit(col, kk * 1.15));
    g.addColorStop(1, lit(col, kk * 0.7));
    c.fillStyle = g;
    c.beginPath();
    c.arc(px, py, r, 0, Math.PI * 2);
    c.fill();
  }
}

/** A pointed leaf with a lit side, a shaded side and a midrib */
function leaf(c: Ctx, x: number, y: number, len: number, wid: number, ang: number, col: RGB, k: number) {
  c.save();
  c.translate(x, y);
  c.rotate(ang);
  c.beginPath();
  c.moveTo(0, 0);
  c.quadraticCurveTo(len * 0.45, -wid, len, 0);
  c.quadraticCurveTo(len * 0.45, wid, 0, 0);
  const g = c.createLinearGradient(0, -wid, 0, wid);
  const facing = Math.cos(ang - LIGHT_ANGLE - Math.PI / 2);
  g.addColorStop(0, lit(col, k * (1.05 + 0.15 * facing)));
  g.addColorStop(0.5, lit(col, k * 0.9));
  g.addColorStop(1, lit(col, k * (0.68 - 0.1 * facing)));
  c.fillStyle = g;
  c.fill();
  c.strokeStyle = lit(col, k * 1.25, 0.5);
  c.lineWidth = Math.max(0.6, wid * 0.08);
  c.beginPath();
  c.moveTo(len * 0.05, 0);
  c.lineTo(len * 0.9, 0);
  c.stroke();
  c.restore();
}

/** Eucalyptus: a curved stem with round, slightly cupped leaves */
function roundLeaves(c: Ctx, x: number, y: number, len: number, ang: number, col: RGB, k: number, rnd: Rand) {
  const n = 6;
  for (let i = 0; i < n; i++) {
    const t = (i + 0.6) / n;
    const bend = Math.sin(t * 2) * 0.25;
    const px = x + Math.cos(ang + bend) * len * t;
    const py = y + Math.sin(ang + bend) * len * t;
    const r = len * (0.13 - t * 0.05) * (0.85 + rnd() * 0.3);
    const side = i % 2 ? 1 : -1;
    const ox = px + Math.cos(ang + (side * Math.PI) / 2) * r * 0.7;
    const oy = py + Math.sin(ang + (side * Math.PI) / 2) * r * 0.7;
    const g = c.createRadialGradient(ox + r * L[0] * 0.5, oy + r * L[1] * 0.5, 0, ox, oy, r);
    g.addColorStop(0, lit(col, k * 1.18));
    g.addColorStop(1, lit(col, k * 0.72));
    c.fillStyle = g;
    ellipse(c, ox, oy, r, r * 0.88, ang);
    c.fill();
  }
}

function grassStem(c: Ctx, x: number, y: number, len: number, ang: number, col: RGB, k: number, tail = false) {
  const ex = x + Math.cos(ang) * len;
  const ey = y + Math.sin(ang) * len;
  c.strokeStyle = lit(col, k * 0.85);
  c.lineWidth = Math.max(1, len * 0.012);
  c.beginPath();
  c.moveTo(x, y);
  c.quadraticCurveTo(x + Math.cos(ang + 0.2) * len * 0.5, y + Math.sin(ang + 0.2) * len * 0.5, ex, ey);
  c.stroke();
  const r = len * (tail ? 0.09 : 0.06);
  const g = c.createRadialGradient(ex + r * L[0] * 0.5, ey + r * L[1] * 0.5, 0, ex, ey, r * 1.6);
  g.addColorStop(0, lit(col, k * 1.2));
  g.addColorStop(1, lit(col, k * 0.75));
  c.fillStyle = g;
  ellipse(c, ex, ey, r * (tail ? 1 : 0.6), r * (tail ? 1.5 : 2.2), ang + Math.PI / 2);
  c.fill();
}

function drawBloom(c: Ctx, b: Bloom, pal: Pal, rnd: Rand) {
  switch (b.kind) {
    case "puff":
      return puff(c, b, rnd);
    case "dahlia":
      return puff(c, b, rnd, true);
    case "daisy":
      return daisy(c, b, rnd, { petals: 8, len: 0.85, wid: 0.42, disc: 0.2, discCol: hex("#e2b43a"), seeds: true });
    case "disc":
      return daisy(c, b, rnd, { petals: 14, len: 0.5, wid: 0.3, disc: 0.5, discCol: mix(b.col, WHITE, 0.35), seeds: true });
    case "sunflower":
      return daisy(c, b, rnd, { petals: 18, len: 0.62, wid: 0.22, disc: 0.42, discCol: hex("#4a2c16"), seeds: true, layers: 2 });
    case "straw":
      return daisy(c, b, rnd, { petals: 14, len: 0.5, wid: 0.32, disc: 0.38, discCol: mix(b.col, hex("#6b3d1d"), 0.5), seeds: true, layers: 3 });
    case "spray":
      return spray(c, b.x, b.y, b.r * 0.9, pal.filler, b.k, rnd, 22);
    case "tail":
      return grassStem(c, b.x, b.y + b.r, b.r * 1.2, -Math.PI / 2 + b.rot * 0.3, pal.grass ?? b.col, b.k, true);
  }
}

/**
 * A dome of blooms: positions on a sunflower-seed spiral, each with a surface normal on the dome.
 * Blooms facing the light are brighter; edge blooms are smaller, turned and drawn first (behind).
 */
function dome(c: Ctx, cx: number, cy: number, R: number, ry: number, pal: Pal, rnd: Rand, count: number, greenery = true) {
  if (greenery) {
    const leaves = Math.round(count * 0.7);
    for (let i = 0; i < leaves; i++) {
      const a = -Math.PI * 0.05 - rnd() * Math.PI * 1.1;
      const len = R * (0.45 + rnd() * 0.4);
      const sx = cx + Math.cos(a) * R * 0.55;
      const sy = cy + Math.sin(a) * ry * 0.55;
      const k = shadeOf(Math.cos(a) * 0.8, Math.sin(a) * 0.8, 0.6, 0.5, 0.55);
      if (pal.round) roundLeaves(c, sx, sy, len * 1.2, a, pal.leaf, k, rnd);
      else leaf(c, sx, sy, len, len * 0.22, a + (rnd() - 0.5) * 0.4, pal.leaf, k);
    }
    if (pal.grass) {
      for (let i = 0; i < 9; i++) {
        const a = -Math.PI / 2 + (rnd() - 0.5) * 1.6;
        grassStem(c, cx + Math.cos(a) * R * 0.3, cy + Math.sin(a) * ry * 0.3, R * (0.7 + rnd() * 0.5), a, pal.grass, 0.95);
      }
    }
  }
  const blooms: Bloom[] = [];
  for (let i = 0; i < count; i++) {
    const rr = 0.93 * Math.sqrt((i + 0.5) / count);
    const th = i * 2.39996 + (rnd() - 0.5) * 0.5;
    const u = Math.cos(th) * rr;
    const v = Math.sin(th) * rr;
    const nz = Math.sqrt(Math.max(0.02, 1 - u * u - v * v));
    const kind = pal.kinds[Math.floor(rnd() * pal.kinds.length)];
    blooms.push({
      kind,
      x: cx + u * R,
      y: cy + v * ry,
      r: R * (0.2 + rnd() * 0.09) * (0.62 + 0.38 * nz),
      col: pal.flowers[Math.floor(rnd() * pal.flowers.length)],
      k: shadeOf(u, v, nz, 0.5, 0.72) * (0.85 + 0.2 * nz),
      tilt: 0.55 + 0.45 * nz,
      rot: Math.atan2(v, u) + Math.PI / 2,
      nz,
    });
  }
  blooms.sort((a, b) => a.nz - b.nz);
  for (const b of blooms) {
    // a little contact shadow under each bloom
    softShadow(c, b.x + b.r * 0.15, b.y + b.r * 0.22, b.r * 1.05, b.r * 0.9 * b.tilt, 0.22);
    drawBloom(c, b, pal, rnd);
  }
}

/* ───────────────────────── scenes ───────────────────────── */

/** Paper fold: a lit sheet with soft creases */
function paperSheet(c: Ctx, pts: [number, number][], col: RGB, k: number, light: [number, number, number, number]) {
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
  const g = c.createLinearGradient(light[0], light[1], light[2], light[3]);
  g.addColorStop(0, lit(col, k * 1.12));
  g.addColorStop(0.55, lit(col, k * 0.95));
  g.addColorStop(1, lit(col, k * 0.7));
  c.fillStyle = g;
  c.fill();
}

function bouquet(c: Ctx, W: number, H: number, pal: Pal, rnd: Rand) {
  backdrop(c, W, H, pal.wall, pal.floor, 0.72);
  const R = Math.min(W * 0.36, H * 0.3);
  const cx = W * 0.5;
  const cy = H * 0.4;
  const tipY = cy + R * 1.78;
  softShadow(c, cx + R * 0.25, tipY + R * 0.05, R * 0.9, R * 0.16, 0.35);
  withShadow(
    c,
    (o) => {
      // back paper rises behind the flowers
      paperSheet(o, [[cx - R * 1.2, cy - R * 0.55], [cx - R * 0.15, cy - R * 1.05], [cx + R * 1.18, cy - R * 0.5], [cx + R * 0.2, tipY]], pal.paper, 0.9, [cx - R, cy - R, cx + R, cy + R]);
      dome(o, cx, cy, R, R * 0.82, pal, rnd, 26);
      // front paper wraps the stems
      paperSheet(o, [[cx - R * 1.12, cy + R * 0.12], [cx - R * 0.1, cy + R * 0.42], [cx + R * 1.08, cy + R * 0.05], [cx + R * 0.12, tipY]], pal.paper, 1, [cx - R, cy, cx + R, tipY]);
      o.strokeStyle = lit(pal.paper, 0.75, 0.6);
      o.lineWidth = Math.max(1, R * 0.012);
      for (let i = 0; i < 3; i++) {
        o.beginPath();
        o.moveTo(cx - R * (0.7 - i * 0.35), cy + R * (0.25 + i * 0.05));
        o.lineTo(cx + R * 0.05 + i * R * 0.04, tipY - R * 0.05);
        o.stroke();
      }
      // twine
      const ty = cy + R * 1.18;
      o.strokeStyle = lit(hex("#e9dcc0"), 0.95);
      o.lineWidth = Math.max(1.5, R * 0.025);
      o.beginPath();
      o.moveTo(cx - R * 0.42, ty - R * 0.03);
      o.quadraticCurveTo(cx, ty + R * 0.07, cx + R * 0.42, ty - R * 0.05);
      o.stroke();
      o.beginPath();
      o.ellipse(cx - R * 0.08, ty + R * 0.02, R * 0.12, R * 0.07, -0.5, 0, Math.PI * 2);
      o.ellipse(cx + R * 0.12, ty + R * 0.02, R * 0.12, R * 0.07, 0.5, 0, Math.PI * 2);
      o.stroke();
    },
    R * 0.06,
    R * 0.1,
    R * 0.18,
    0.3,
  );
}

function vase(c: Ctx, W: number, H: number, pal: Pal, rnd: Rand) {
  backdrop(c, W, H, pal.wall, pal.floor, 0.68);
  const Hv = H * 0.36;
  const Wv = Math.min(W * 0.3, Hv * 0.66);
  const cx = W * 0.5;
  const base = H * 0.88;
  const top = base - Hv;
  // cast shadow on the table, thrown right by the light from the left
  softShadow(c, cx + Wv * 0.85, base - Hv * 0.03, Wv * 1.25, Hv * 0.12, 0.38);
  const R = Math.min(W * 0.4, H * 0.32);
  withShadow(
    c,
    (o) => {
      dome(o, cx, top - R * 0.32, R, R * 0.72, pal, rnd, 24);
      // vase body
      o.beginPath();
      o.moveTo(cx - Wv * 0.28, top);
      o.bezierCurveTo(cx - Wv * 0.32, top + Hv * 0.18, cx - Wv * 0.62, top + Hv * 0.3, cx - Wv * 0.52, top + Hv * 0.7);
      o.bezierCurveTo(cx - Wv * 0.46, top + Hv * 0.92, cx - Wv * 0.32, base, cx - Wv * 0.3, base);
      o.lineTo(cx + Wv * 0.3, base);
      o.bezierCurveTo(cx + Wv * 0.32, base, cx + Wv * 0.46, top + Hv * 0.92, cx + Wv * 0.52, top + Hv * 0.7);
      o.bezierCurveTo(cx + Wv * 0.62, top + Hv * 0.3, cx + Wv * 0.32, top + Hv * 0.18, cx + Wv * 0.28, top);
      o.closePath();
      const g = o.createLinearGradient(cx - Wv * 0.6, 0, cx + Wv * 0.6, 0);
      g.addColorStop(0, lit(pal.vase, 0.95));
      g.addColorStop(0.27, lit(pal.vase, 1.22));
      g.addColorStop(0.4, lit(pal.vase, 1.05));
      g.addColorStop(1, lit(pal.vase, 0.55));
      o.fillStyle = g;
      o.fill();
      const v = o.createLinearGradient(0, top, 0, base);
      v.addColorStop(0, "rgba(30,10,20,0.18)");
      v.addColorStop(0.25, "rgba(30,10,20,0)");
      v.addColorStop(1, "rgba(30,10,20,0.16)");
      o.fillStyle = v;
      o.fill();
      // mouth
      o.fillStyle = lit(pal.vase, 0.35);
      ellipse(o, cx, top, Wv * 0.28, Wv * 0.07);
      o.fill();
      // drooping leaves over the rim
      for (let i = 0; i < 4; i++) {
        const side = i % 2 ? 1 : -1;
        leaf(o, cx + side * Wv * 0.2, top - Hv * 0.02, R * 0.55, R * 0.12, (side > 0 ? 0.5 : Math.PI - 0.5) + (rnd() - 0.5) * 0.3, pal.leaf, side < 0 ? 1.05 : 0.75);
      }
    },
    Wv * 0.05,
    Wv * 0.05,
    Wv * 0.15,
    0.25,
  );
}

function tulipHead(c: Ctx, x: number, y: number, s: number, ang: number, col: RGB, k: number) {
  c.save();
  c.translate(x, y);
  c.rotate(ang);
  const petal = (ox: number, w: number, kk: number) => {
    c.beginPath();
    c.moveTo(ox - w, 0);
    c.bezierCurveTo(ox - w * 1.1, -s * 0.7, ox - w * 0.2, -s * 1.15, ox + w * 0.1, -s * 1.1);
    c.bezierCurveTo(ox + w * 0.5, -s * 0.9, ox + w * 1.1, -s * 0.55, ox + w, 0);
    c.quadraticCurveTo(ox, s * 0.25, ox - w, 0);
    const g = c.createLinearGradient(ox - w, 0, ox + w, 0);
    g.addColorStop(0, lit(col, kk * 1.15));
    g.addColorStop(1, lit(col, kk * 0.65));
    c.fillStyle = g;
    c.fill();
  };
  petal(0, s * 0.42, k * 0.8);
  petal(-s * 0.2, s * 0.36, k);
  petal(s * 0.22, s * 0.36, k * 0.9);
  c.restore();
}

/** A wrapped bunch lying on paper, seen from above */
function stem(c: Ctx, W: number, H: number, pal: Pal, rnd: Rand) {
  surface(c, W, H, pal.paper);
  const S = Math.min(W, H);
  const ang = -0.55;
  const cx = W * 0.5;
  const cy = H * 0.55;
  withShadow(
    c,
    (o) => {
      o.save();
      o.translate(cx, cy);
      o.rotate(ang);
      const len = Math.hypot(W, H) * 0.42;
      const n = 11;
      for (let i = 0; i < n; i++) {
        const off = (i - n / 2) * S * 0.028;
        o.strokeStyle = lit(pal.leaf, 0.9 + (i % 3) * 0.08);
        o.lineWidth = Math.max(1.5, S * 0.012);
        o.beginPath();
        o.moveTo(-len * 0.75, off * 0.5);
        o.lineTo(len * 0.25, off * 1.4);
        o.stroke();
      }
      for (let i = 0; i < 5; i++) leaf(o, -len * 0.1 + i * S * 0.02, (i - 2) * S * 0.05, S * 0.32, S * 0.05, (i - 2) * 0.35, pal.leaf, 0.9 + i * 0.04);
      for (let i = 0; i < n; i++) {
        const off = (i - n / 2) * S * 0.04;
        tulipHead(o, len * 0.3 + (rnd() - 0.5) * S * 0.06, off, S * 0.085, Math.PI / 2 + (i - n / 2) * 0.05, pal.flowers[i % pal.flowers.length], 0.95 + (rnd() - 0.5) * 0.2);
      }
      // paper sleeve
      paperSheet(o, [[-len * 0.5, -S * 0.17], [-len * 0.05, -S * 0.26], [-len * 0.05, S * 0.26], [-len * 0.5, S * 0.17]], hex("#f4ede2"), 1, [-len * 0.5, -S * 0.3, -len * 0.05, S * 0.3]);
      o.strokeStyle = lit(hex("#b89566"), 0.9);
      o.lineWidth = Math.max(1.5, S * 0.012);
      o.beginPath();
      o.moveTo(-len * 0.28, -S * 0.22);
      o.lineTo(-len * 0.28, S * 0.22);
      o.stroke();
      o.restore();
    },
    S * 0.03,
    S * 0.045,
    S * 0.05,
    0.35,
  );
}

function wreath(c: Ctx, W: number, H: number, pal: Pal, rnd: Rand) {
  backdrop(c, W, H, pal.wall, pal.wall, 1);
  const cx = W * 0.5;
  const cy = H * 0.54;
  const R = Math.min(W, H) * 0.32;
  withShadow(
    c,
    (o) => {
      o.strokeStyle = lit(hex("#c8b49a"), 0.9);
      o.lineWidth = Math.max(1.5, R * 0.02);
      o.beginPath();
      o.moveTo(cx - R * 0.08, cy - R * 0.95);
      o.lineTo(cx - R * 0.02, 0);
      o.moveTo(cx + R * 0.08, cy - R * 0.95);
      o.lineTo(cx + R * 0.02, 0);
      o.stroke();
      const n = 54;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        const rr = R * (0.92 + (rnd() - 0.5) * 0.18);
        const x = cx + Math.cos(a) * rr;
        const y = cy + Math.sin(a) * rr;
        const k = shadeOf(Math.cos(a), Math.sin(a), 0.6, 0.5, 0.6);
        if (pal.round && i % 2) roundLeaves(o, x, y, R * 0.35, a + Math.PI / 2 + (rnd() - 0.5) * 0.6, pal.leaf, k, rnd);
        else leaf(o, x, y, R * 0.32, R * 0.07, a + Math.PI / 2 + (rnd() - 0.5) * 0.8, pal.leaf, k);
      }
      const blooms: Bloom[] = [];
      for (let i = 0; i < 9; i++) {
        const a = Math.PI * (0.55 + rnd() * 0.6);
        const nz = 0.7 + rnd() * 0.3;
        blooms.push({
          kind: pal.kinds[i % pal.kinds.length],
          x: cx + Math.cos(a) * R * 0.95,
          y: cy + Math.sin(a) * R * 0.95,
          r: R * (0.15 + rnd() * 0.07),
          col: pal.flowers[i % pal.flowers.length],
          k: shadeOf(Math.cos(a) * 0.5, Math.sin(a) * 0.5, nz),
          tilt: 0.75 + rnd() * 0.2,
          rot: a,
          nz,
        });
      }
      blooms.sort((a, b) => a.nz - b.nz).forEach((b) => drawBloom(o, b, pal, rnd));
      // ribbon bow
      o.fillStyle = lit(hex("#f6b3c6"), 0.95);
      ellipse(o, cx - R * 0.13, cy - R * 0.98, R * 0.14, R * 0.07, -0.35);
      o.fill();
      ellipse(o, cx + R * 0.13, cy - R * 0.98, R * 0.14, R * 0.07, 0.35);
      o.fill();
    },
    R * 0.06,
    R * 0.1,
    R * 0.12,
    0.32,
  );
}

function installation(c: Ctx, W: number, H: number, pal: Pal, rnd: Rand) {
  backdrop(c, W, H, hex("#efe7df"), hex("#d9cbbd"), 0.7);
  // tall window light on the wall
  const wg = c.createLinearGradient(W * 0.06, 0, W * 0.2, 0);
  wg.addColorStop(0, "rgba(255,255,245,0)");
  wg.addColorStop(0.5, "rgba(255,255,245,0.45)");
  wg.addColorStop(1, "rgba(255,255,245,0)");
  c.fillStyle = wg;
  c.fillRect(W * 0.06, H * 0.05, W * 0.14, H * 0.62);
  // aisle
  const fy = H * 0.7;
  c.fillStyle = lit(hex("#f6efe6"), 1.02);
  c.beginPath();
  c.moveTo(W * 0.45, fy);
  c.lineTo(W * 0.55, fy);
  c.lineTo(W * 0.72, H);
  c.lineTo(W * 0.28, H);
  c.closePath();
  c.fill();
  // chairs in perspective
  for (let row = 0; row < 4; row++) {
    const t = row / 4;
    const y = fy + (H - fy) * (0.15 + t * 0.85);
    const s = 0.45 + t * 0.9;
    for (const side of [-1, 1]) {
      for (let k = 0; k < 3; k++) {
        const x = W * 0.5 + side * (W * 0.12 * s + k * W * 0.07 * s);
        softShadow(c, x + W * 0.012 * s, y + H * 0.012 * s, W * 0.03 * s, H * 0.01 * s, 0.3);
        c.fillStyle = lit(hex("#c9b49a"), 0.75 + k * 0.05);
        c.fillRect(x - W * 0.022 * s, y - H * 0.05 * s, W * 0.044 * s, H * 0.05 * s);
      }
    }
  }
  const ax0 = W * 0.27;
  const ax1 = W * 0.73;
  const top = H * 0.14;
  const pt = (t: number): [number, number] => {
    const a = Math.PI * (1 - t);
    return [W * 0.5 + Math.cos(a) * (ax1 - ax0) * 0.5, fy - Math.sin(a) * (fy - top)];
  };
  withShadow(
    c,
    (o) => {
      o.strokeStyle = lit(hex("#8f7d69"), 0.8);
      o.lineWidth = Math.max(2, W * 0.004);
      o.beginPath();
      for (let i = 0; i <= 40; i++) {
        const [x, y] = pt(i / 40);
        if (i) o.lineTo(x, y);
        else o.moveTo(x, y);
      }
      o.stroke();
      const blooms: Bloom[] = [];
      const S = Math.min(W, H);
      for (let i = 0; i < 60; i++) {
        // heavy at the lower left, a smaller cluster at the lower right, thinning over the top
        const t = rnd() < 0.68 ? Math.pow(rnd(), 1.5) * 0.62 : 1 - Math.pow(rnd(), 1.5) * 0.4;
        const [x, y] = pt(t);
        const nz = 0.6 + rnd() * 0.4;
        const ang = rnd() * Math.PI * 2;
        const spread = S * 0.08 * (1.2 - Math.min(t, 1 - t) * 1.2);
        blooms.push({
          kind: pal.kinds[Math.floor(rnd() * pal.kinds.length)],
          x: x + Math.cos(ang) * spread,
          y: y + Math.sin(ang) * spread,
          r: S * (0.04 + rnd() * 0.03) * (1.3 - Math.min(t, 1 - t) * 1.1),
          col: pal.flowers[Math.floor(rnd() * pal.flowers.length)],
          k: shadeOf(Math.cos(ang) * 0.5, Math.sin(ang) * 0.5, nz),
          tilt: 0.7 + rnd() * 0.3,
          rot: ang,
          nz,
        });
        if (i % 3 === 0) leaf(o, x, y, S * 0.09, S * 0.02, ang, pal.leaf, 0.9);
      }
      blooms.sort((a, b) => a.nz - b.nz).forEach((b) => drawBloom(o, b, pal, rnd));
    },
    W * 0.008,
    H * 0.012,
    W * 0.02,
    0.3,
  );
  // petals on the aisle
  for (let i = 0; i < 26; i++) {
    const y = fy + (H - fy) * rnd();
    const x = W * 0.5 + (rnd() - 0.5) * ((y - fy) / (H - fy)) * W * 0.38;
    c.fillStyle = lit(pal.flowers[i % pal.flowers.length], 1);
    ellipse(c, x, y, W * 0.006, W * 0.003, rnd() * 3);
    c.fill();
  }
}

function table(c: Ctx, W: number, H: number, pal: Pal, rnd: Rand) {
  backdrop(c, W, H, hex("#cdb9a6"), hex("#bba591"), 0.3);
  const near = H * 1.02;
  const far = H * 0.2;
  const xAt = (t: number, side: number) => W * 0.5 + side * (W * 0.1 + t * W * 0.38);
  const yAt = (t: number) => far + (near - far) * t * t;
  // cloth
  const cg = c.createLinearGradient(0, far, 0, near);
  cg.addColorStop(0, lit(hex("#f6f1e8"), 0.88));
  cg.addColorStop(1, lit(hex("#f6f1e8"), 1.06));
  c.fillStyle = cg;
  c.beginPath();
  c.moveTo(xAt(0, -1), far);
  c.lineTo(xAt(0, 1), far);
  c.lineTo(xAt(1, 1), near);
  c.lineTo(xAt(1, -1), near);
  c.closePath();
  c.fill();
  // far to near: plates, candles, the runner
  for (let i = 0; i < 9; i++) {
    const t = 0.12 + (i / 8) * 0.88;
    const y = yAt(t);
    const s = 0.2 + t * t;
    for (const side of [-1, 1]) {
      const x = W * 0.5 + side * (W * 0.05 + t * W * 0.25);
      softShadow(c, x + W * 0.01 * s, y + H * 0.008 * s, W * 0.05 * s, H * 0.018 * s, 0.25);
      const pg = c.createRadialGradient(x - W * 0.01 * s, y - H * 0.006 * s, 0, x, y, W * 0.048 * s);
      pg.addColorStop(0, lit(hex("#ffffff"), 1.05));
      pg.addColorStop(0.7, lit(hex("#efe9e0"), 0.95));
      pg.addColorStop(1, lit(hex("#d6cdc0"), 0.85));
      c.fillStyle = pg;
      ellipse(c, x, y, W * 0.045 * s, H * 0.016 * s);
      c.fill();
    }
    // runner blooms
    const R = W * 0.05 * s;
    for (let j = 0; j < 3; j++) {
      const bx = W * 0.5 + (rnd() - 0.5) * W * 0.06 * s;
      const by = y + (rnd() - 0.5) * H * 0.02 * s;
      leaf(c, bx, by, R * 1.4, R * 0.3, rnd() * 6, pal.leaf, 0.85);
      drawBloom(c, { kind: pal.kinds[j % pal.kinds.length], x: bx, y: by - R * 0.3, r: R * (0.7 + rnd() * 0.4), col: pal.flowers[(i + j) % pal.flowers.length], k: 0.95 + rnd() * 0.15, tilt: 0.6, rot: 0, nz: 1 }, pal, rnd);
    }
    // candle
    if (i % 2 === 1) {
      const cx = W * 0.5 + W * 0.07 * s;
      const ch = H * 0.07 * s;
      const glow = c.createRadialGradient(cx, y - ch, 0, cx, y - ch, W * 0.06 * s);
      glow.addColorStop(0, "rgba(255,220,150,0.55)");
      glow.addColorStop(1, "rgba(255,220,150,0)");
      c.fillStyle = glow;
      c.fillRect(cx - W * 0.06 * s, y - ch - W * 0.06 * s, W * 0.12 * s, W * 0.12 * s);
      const wg = c.createLinearGradient(cx - W * 0.006 * s, 0, cx + W * 0.006 * s, 0);
      wg.addColorStop(0, lit(hex("#fffaf0"), 1.05));
      wg.addColorStop(1, lit(hex("#e8dccb"), 0.8));
      c.fillStyle = wg;
      c.fillRect(cx - W * 0.006 * s, y - ch, W * 0.012 * s, ch);
      c.fillStyle = "rgba(255,200,90,0.95)";
      ellipse(c, cx, y - ch - H * 0.008 * s, W * 0.003 * s, H * 0.008 * s);
      c.fill();
    }
  }
}

function workshop(c: Ctx, W: number, H: number, pal: Pal, rnd: Rand) {
  const wood = hex("#b88a5e");
  surface(c, W, H, wood);
  c.strokeStyle = "rgba(80,40,20,0.12)";
  for (let i = 0; i < 40; i++) {
    c.lineWidth = 1 + rnd() * 2;
    const y = rnd() * H;
    c.beginPath();
    c.moveTo(0, y);
    c.bezierCurveTo(W * 0.3, y + (rnd() - 0.5) * 20, W * 0.7, y + (rnd() - 0.5) * 20, W, y + (rnd() - 0.5) * 10);
    c.stroke();
  }
  const S = Math.min(W, H);
  withShadow(
    c,
    (o) => {
      for (let i = 0; i < 6; i++) {
        const x = W * (0.12 + i * 0.13);
        const y = H * (0.25 + (i % 2) * 0.12);
        const ang = 1.1 + (rnd() - 0.5) * 0.4;
        const len = S * 0.55;
        o.strokeStyle = lit(pal.leaf, 0.9);
        o.lineWidth = Math.max(1.5, S * 0.01);
        o.beginPath();
        o.moveTo(x, y);
        o.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
        o.stroke();
        leaf(o, x + Math.cos(ang) * len * 0.45, y + Math.sin(ang) * len * 0.45, S * 0.14, S * 0.035, ang - 0.7, pal.leaf, 0.95);
        drawBloom(o, { kind: pal.kinds[i % pal.kinds.length], x, y, r: S * 0.08, col: pal.flowers[i % pal.flowers.length], k: 1, tilt: 1, rot: rnd() * 6, nz: 1 }, pal, rnd);
      }
      // twine spool
      const sx = W * 0.82;
      const sy = H * 0.78;
      const sr = S * 0.1;
      const sg = o.createRadialGradient(sx - sr * 0.3, sy - sr * 0.3, 0, sx, sy, sr);
      sg.addColorStop(0, lit(hex("#e6d3ae"), 1.1));
      sg.addColorStop(1, lit(hex("#b8996c"), 0.85));
      o.fillStyle = sg;
      o.beginPath();
      o.arc(sx, sy, sr, 0, Math.PI * 2);
      o.fill();
      o.strokeStyle = "rgba(90,60,30,0.25)";
      for (let r = sr * 0.3; r < sr; r += sr * 0.12) {
        o.beginPath();
        o.arc(sx, sy, r, 0, Math.PI * 2);
        o.stroke();
      }
      o.fillStyle = lit(hex("#6b4a2c"), 0.8);
      o.beginPath();
      o.arc(sx, sy, sr * 0.22, 0, Math.PI * 2);
      o.fill();
      // scissors
      const kx = W * 0.3;
      const ky = H * 0.8;
      o.save();
      o.translate(kx, ky);
      o.rotate(-0.25);
      const metal = o.createLinearGradient(0, -S * 0.02, 0, S * 0.02);
      metal.addColorStop(0, lit(hex("#d9dde2"), 1.15));
      metal.addColorStop(1, lit(hex("#7d848c"), 0.8));
      o.fillStyle = metal;
      o.beginPath();
      o.moveTo(0, -S * 0.012);
      o.lineTo(S * 0.26, -S * 0.004);
      o.lineTo(0, S * 0.01);
      o.fill();
      o.beginPath();
      o.moveTo(0, S * 0.012);
      o.lineTo(S * 0.25, S * 0.018);
      o.lineTo(0, -S * 0.004);
      o.fill();
      o.strokeStyle = lit(hex("#2c1830"), 1);
      o.lineWidth = S * 0.016;
      o.beginPath();
      o.ellipse(-S * 0.06, -S * 0.03, S * 0.045, S * 0.03, 0.3, 0, Math.PI * 2);
      o.stroke();
      o.beginPath();
      o.ellipse(-S * 0.06, S * 0.035, S * 0.045, S * 0.03, -0.3, 0, Math.PI * 2);
      o.stroke();
      o.restore();
    },
    S * 0.012,
    S * 0.02,
    S * 0.025,
    0.38,
  );
}

function map(c: Ctx, W: number, H: number, _pal: Pal, rnd: Rand) {
  surface(c, W, H, hex("#f3ecdc"));
  const S = Math.max(W, H);
  // city blocks, slightly raised so they catch the light and cast a small shadow
  withShadow(
    c,
    (o) => {
      const step = S * 0.085;
      for (let gx = -1; gx < W / step + 1; gx++) {
        for (let gy = -1; gy < H / step + 1; gy++) {
          const x = gx * step + (gy % 2) * step * 0.3 + rnd() * step * 0.08;
          const y = gy * step + rnd() * step * 0.08;
          const w = step * (0.72 + rnd() * 0.12);
          const h = step * (0.68 + rnd() * 0.14);
          const g = o.createLinearGradient(x, y, x + w, y + h);
          g.addColorStop(0, lit(hex("#ebe1cd"), 1.05));
          g.addColorStop(1, lit(hex("#ebe1cd"), 0.88));
          o.fillStyle = g;
          o.beginPath();
          o.roundRect(x, y, w, h, step * 0.06);
          o.fill();
        }
      }
    },
    S * 0.003,
    S * 0.004,
    S * 0.006,
    0.25,
  );
  // park
  const pg = c.createRadialGradient(W * 0.2, H * 0.75, 0, W * 0.2, H * 0.75, S * 0.18);
  pg.addColorStop(0, lit(hex("#b9cf95"), 1.05));
  pg.addColorStop(1, lit(hex("#9fbd7a"), 0.9));
  c.fillStyle = pg;
  c.beginPath();
  c.ellipse(W * 0.2, H * 0.78, S * 0.16, S * 0.1, -0.3, 0, Math.PI * 2);
  c.fill();
  // river: lit bank on the top-left edge
  const river = (w: number, style: string) => {
    c.strokeStyle = style;
    c.lineWidth = w;
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(-S * 0.05, H * 0.28);
    c.bezierCurveTo(W * 0.3, H * 0.12, W * 0.45, H * 0.55, W * 0.7, H * 0.45);
    c.bezierCurveTo(W * 0.85, H * 0.4, W * 0.95, H * 0.62, W * 1.05, H * 0.7);
    c.stroke();
  };
  river(S * 0.06, lit(hex("#8fbcc0"), 0.75));
  river(S * 0.045, lit(hex("#a6d0d1"), 1));
  river(S * 0.012, "rgba(255,255,255,0.35)");
  // streets
  c.strokeStyle = "rgba(255,255,255,0.9)";
  c.lineWidth = S * 0.01;
  c.beginPath();
  c.moveTo(0, H * 0.62);
  c.lineTo(W, H * 0.58);
  c.moveTo(W * 0.38, 0);
  c.lineTo(W * 0.52, H);
  c.stroke();
  // pin
  const px = W * 0.5;
  const py = H * 0.5;
  const pr = S * 0.035;
  softShadow(c, px + pr * 0.6, py + pr * 0.25, pr * 1.2, pr * 0.45, 0.45);
  c.save();
  c.translate(px, py - pr * 1.9);
  const pinG = c.createRadialGradient(-pr * 0.35, -pr * 0.35, 0, 0, 0, pr * 1.3);
  pinG.addColorStop(0, lit(hex("#4048e0"), 1.25));
  pinG.addColorStop(1, lit(hex("#2b33d1"), 0.7));
  c.fillStyle = pinG;
  c.beginPath();
  c.arc(0, 0, pr, Math.PI * 0.85, Math.PI * 0.15);
  c.lineTo(0, pr * 1.9);
  c.closePath();
  c.fill();
  c.fillStyle = lit(hex("#fff8e8"), 1);
  c.beginPath();
  c.arc(0, 0, pr * 0.38, 0, Math.PI * 2);
  c.fill();
  c.restore();
}

/* ───────────────────────── entry ───────────────────────── */

const SCENES: Record<SceneName, (c: Ctx, W: number, H: number, pal: Pal, rnd: Rand) => void> = {
  bouquet,
  vase,
  stem,
  wreath,
  installation,
  table,
  workshop,
  map,
};

/** Draws a placeholder into the canvas at w × h device pixels. */
export function drawScene(canvas: HTMLCanvasElement, scene: SceneName, w: number, h: number, palette: FlowerPalette = "blush", seed = 1) {
  canvas.width = w;
  canvas.height = h;
  const c = canvas.getContext("2d");
  if (!c) return;
  const rnd = rng(seed * 7919 + scene.length);
  SCENES[scene](c, w, h, PALETTES[palette], rnd);
  vignette(c, w, h, scene === "map" ? 0.1 : 0.2);
  grain(c, w, h, 0.07);
}

/** The flower colours of a palette, for things drawn elsewhere (sunflowers, the blast). */
export const paletteColours = (p: FlowerPalette) => PALETTES[p].flowers;
