/**
 * A small 2D physics world for the sunflowers: circles that fall, bounce and roll off the cards.
 * Cards are moving (kinematic) rounded rectangles at any angle, so dragging a card bats flowers away.
 * Units are page pixels and seconds. Written by Chrollo.
 */

export type Ball = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  a: number; // angle (rad), for drawing the roll
  av: number; // angular velocity (rad/s)
  el: HTMLElement;
  held: boolean;
  tx: number; // pointer target while held
  ty: number;
};

export type Box = {
  cx: number;
  cy: number;
  hw: number;
  hh: number;
  ang: number;
  rad: number; // corner radius
  vx: number;
  vy: number;
  va: number;
};

export const TUNE = {
  /** Gravity at 1440 px wide, px/s². Scaled by width so the fall feels the same on any screen. */
  gravity: 2000,
  /** Bounce: 0.8 keeps about two thirds of the energy */
  restitution: 0.8,
  /** Velocity kept per second in the air (0.0005 per frame at 60 fps) */
  airKeep: Math.pow(1 - 0.0005, 60),
  /** Sliding friction against cards and walls (small: flowers roll) */
  friction: 0.03,
  /** Spring that pulls a held flower to the pointer */
  holdStiffness: 420,
  holdDamping: 28,
  substeps: 3,
};

export class World {
  balls: Ball[] = [];
  boxes: Box[] = [];
  width = 1000;
  height = 1000;
  gravity = TUNE.gravity;

  step(dt: number) {
    const h = dt / TUNE.substeps;
    const air = Math.pow(TUNE.airKeep, h);
    for (let s = 0; s < TUNE.substeps; s++) {
      for (const b of this.balls) {
        if (b.held) {
          const ax = (b.tx - b.x) * TUNE.holdStiffness - b.vx * TUNE.holdDamping;
          const ay = (b.ty - b.y) * TUNE.holdStiffness - b.vy * TUNE.holdDamping;
          b.vx += ax * h;
          b.vy += ay * h;
        } else {
          b.vy += this.gravity * h;
          b.vx *= air;
          b.vy *= air;
        }
        b.x += b.vx * h;
        b.y += b.vy * h;
        b.a += b.av * h;
        b.av *= Math.pow(0.6, h);
      }
      for (const b of this.balls) {
        for (const box of this.boxes) collideBox(b, box);
        this.walls(b);
      }
      for (let i = 0; i < this.balls.length; i++) {
        for (let j = i + 1; j < this.balls.length; j++) collideBalls(this.balls[i], this.balls[j]);
      }
    }
  }

  /** Floor at the bottom of the page and walls at both sides. No ceiling: a hard throw can leave the top. */
  private walls(b: Ball) {
    const e = TUNE.restitution;
    if (b.y > this.height - b.r) {
      b.y = this.height - b.r;
      if (b.vy > 0) b.vy = -b.vy * e;
      b.vx *= 0.995;
      b.av = b.vx / b.r;
    }
    if (b.x < b.r) {
      b.x = b.r;
      if (b.vx < 0) b.vx = -b.vx * e;
    }
    if (b.x > this.width - b.r) {
      b.x = this.width - b.r;
      if (b.vx > 0) b.vx = -b.vx * e;
    }
  }
}

function collideBox(b: Ball, box: Box) {
  // quick reject
  const reach = Math.hypot(box.hw, box.hh) + b.r;
  const dx = b.x - box.cx;
  const dy = b.y - box.cy;
  if (dx * dx + dy * dy > reach * reach) return;

  const cos = Math.cos(box.ang);
  const sin = Math.sin(box.ang);
  // ball centre in the box's own frame
  const lx = cos * dx + sin * dy;
  const ly = -sin * dx + cos * dy;
  const rad = Math.min(box.rad, box.hw, box.hh);
  const ix = box.hw - rad;
  const iy = box.hh - rad;
  const qx = Math.max(-ix, Math.min(ix, lx));
  const qy = Math.max(-iy, Math.min(iy, ly));
  let nx = lx - qx;
  let ny = ly - qy;
  let dist = Math.hypot(nx, ny);
  let pen: number;
  if (dist > 1e-6) {
    pen = b.r + rad - dist;
    if (pen <= 0) return;
    nx /= dist;
    ny /= dist;
  } else {
    // centre inside the core: push out through the nearest face
    const px = box.hw - Math.abs(lx);
    const py = box.hh - Math.abs(ly);
    if (px < py) {
      nx = Math.sign(lx) || 1;
      ny = 0;
      pen = px + b.r;
    } else {
      nx = 0;
      ny = Math.sign(ly) || 1;
      pen = py + b.r;
    }
    dist = 0;
  }
  // back to page space
  const wx = cos * nx - sin * ny;
  const wy = sin * nx + cos * ny;
  b.x += wx * pen;
  b.y += wy * pen;

  // velocity of the card surface at the contact point
  const cxp = b.x - wx * b.r - box.cx;
  const cyp = b.y - wy * b.r - box.cy;
  const svx = box.vx - box.va * cyp;
  const svy = box.vy + box.va * cxp;
  const rvx = b.vx - svx;
  const rvy = b.vy - svy;
  const vn = rvx * wx + rvy * wy;
  if (vn < 0) {
    const e = TUNE.restitution;
    b.vx -= (1 + e) * vn * wx;
    b.vy -= (1 + e) * vn * wy;
    // tangential friction and roll
    const tx = -wy;
    const ty = wx;
    const vt = rvx * tx + rvy * ty;
    b.vx -= vt * tx * TUNE.friction;
    b.vy -= vt * ty * TUNE.friction;
    b.av = vt / b.r;
  }
}

function collideBalls(a: Ball, b: Ball) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const min = a.r + b.r;
  const d2 = dx * dx + dy * dy;
  if (d2 >= min * min || d2 < 1e-6) return;
  const d = Math.sqrt(d2);
  const nx = dx / d;
  const ny = dy / d;
  const pen = (min - d) / 2;
  a.x -= nx * pen;
  a.y -= ny * pen;
  b.x += nx * pen;
  b.y += ny * pen;
  const vn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
  if (vn >= 0) return;
  const j = (-(1 + TUNE.restitution) * vn) / 2;
  a.vx -= j * nx;
  a.vy -= j * ny;
  b.vx += j * nx;
  b.vy += j * ny;
}
