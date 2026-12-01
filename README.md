# Template 03 · Florist

A VidaKai Studio template: a site that visitors can rearrange. Every page is a board of cards on a square grid. Switch on **Arrange** and every card can be dragged, turned and resized; save it and you get a link to your version. The switch's ball is a sunflower you can pull off and throw, and it bounces off the cards. A "Do not press" button knocks the cards around. Between pages, cards that appear on both pages glide to their new places.

The demo content is a fictional florist, **VidaKai Flowers**, a floral studio and shop in Ghent.

## Stack

- **Next.js 16** (App Router, TypeScript), statically prerendered, four pages plus one page per arrangement
- **Tailwind CSS 4** for a few utilities, CSS Modules for components
- **GSAP** (core and CustomEase) for animation, **Lenis** for smooth scroll
- **Canvas 2D** for the placeholder photos, a small physics solver of our own for the sunflowers (no physics or 3D library)
- **Google Fonts** via `next/font`: Bricolage Grotesque (display), Instrument Sans (body)

## Run

```bash
npm install
npm run dev
```

```bash
npm run build && npm start
```

```bash
npm run lint
```

## Make it a client's site

| What | Where |
| --- | --- |
| All copy, prices, hours, links, contact details, arrangements, image slots **and every card's position** | `src/content/site.ts` |
| Colours, grid size, the spring curve | `:root` in `src/app/globals.css` |
| Fonts | `src/app/layout.tsx` |
| Built-in placeholder photos | `src/lib/blooms.ts` |
| Physics tuning (gravity, bounce, friction) | `TUNE` in `src/lib/physics.ts` |
| Blast strength | constants at the top of `src/lib/blast.ts` |
| Turn edit mode off entirely | `site.arrange.enabled = false` |

### Re-theme

Change the block at the top of `globals.css`:

```css
--ground: #efd95c;   /* page background */
--ink: #2c1830;      /* text, dark cards */
--card: #fff8e8;     /* light cards */
--petal: #f6b3c6;    /* pink cards, the danger button */
--stem: #9bc46d;     /* green cards */
--edit: #2b33d1;     /* edit mode: outlines, grid lines, switch, shock ring */
--track: #d7c04a;    /* switch track at rest */
```

The blast reads `--edit` and `--petal` at runtime for its rings, so keep them as plain colours.

### Placing cards

Every block in `site.pages.*.blocks` has two positions, `[column, row, width, height]` counted in cells from 1:

```ts
{ id: "arr-meadow", kind: "arrangement", slug: "meadow", lg: [41, 6, 18, 22], sm: [10, 30, 25, 30] }
```

Add `z` to stack overlapping cards: the default is 2, and higher sits on top. The "Do not press" button uses this. It is placed under the Peony cloud card (`z: 3`) so only a sliver of pink shows at its edge on the first screen (on phones, under "In the shop this week", a short scroll down), which makes people curious. Pressing the sliver blasts the card off it. A card that has keyboard focus always comes to the front, so the hidden button is never focused unseen.

`lg` is the desktop grid, 61 cells across. `sm` is the phone grid (900 px and below), 35 cells across. A cell is the board width divided by that number, so the whole page scales with the window, type included. Leave gaps; the scattered rhythm is the design. A card that uses the **same id on two pages** (here `arr-meadow`, `hours`, `footer`) moves to its new place during the page change.

Block kinds: `arrangement`, `text`, `list`, `photo`, `quote`, `price`, `step`, `cta`, `hours`, `danger`, `map`, `form`, `contact`, `faq`, `footer`. The first `text` block on a page is its `h1`.

### Image slots

```ts
{ type: "scene", scene: "bouquet", palette: "blush", seed: 23, alt: "…" } // drawn in code
{ type: "image", src: "/img/peonies.jpg", alt: "…" }                     // a real photo in /public
```

Scenes: `bouquet`, `vase`, `stem` (a wrapped bunch from above), `wreath`, `installation` (ceremony arch), `table`, `workshop`, `map`. Palettes: `blush`, `meadow`, `citrus`, `berry`, `white`, `ochre`, `tulip`, `coral`. `seed` changes the arrangement.

## How the effects work

### The board (`components/board/`)

`Board` is a CSS grid of square cells inside a size container, so `cqw` means "% of the board width". Each `Widget` sits in its grid slot. Its free transform is stored as `{x, y, r, s, z}`: x and y go on the slot as `translate(…cqw)`, so a layout made at 1440 holds at 1920, while rotation and scale go on the card inside. All of this lives in `lib/arrange.ts` as plain module state, so dragging never re-renders React.

### Arrange mode

- Turn it on with the switch, Shift+G, or any "Switch on Arrange" button. Grid lines appear (one per cell, `--edit` at 30%), and every card gets an outline.
- **Drag** a card anywhere. It jumps to the top layer. Shift snaps to whole cells.
- **Top handle** turns the card around its centre (36 px above, on a 26 px stem). Shift snaps to 15°.
- **Corner handles** scale along the diagonal. The pointer movement is turned into the card's own axes and projected on the diagonal ÷ √2, and the centre shifts by half the growth, so the opposite corner stays put. The minimum size is one cell, the maximum 4×, and Shift snaps the width to cells.
- **Pinch** with two fingers to move, scale and turn at once. Handles hide on touch, and the browser's own pinch-zoom is blocked on cards while arranging.
- **Keyboard:** Tab to a card, arrows move it (Shift for a whole cell), `[` and `]` turn it, `+` and `−` resize it.
- **Tidy up** tweens every moved card back to its slot together, over 0.8 s with the studio spring (a fast rise, about 3% overshoot, settled by two thirds).
- **Save** asks for a name and builds a link, `?arrangement=…`, that opens the page exactly as you left it. The link is a compact, URL-safe list of `id:x,y,r,s,z`, so no server is needed. The enquiry form fills it in for you.
- Each page keeps its own arrangement while you browse.

### The sunflower switch (`components/site/ArrangeSwitch.tsx`)

- The track is 4 × 2 cells and the ball is a 2-cell sunflower (6 × 3 and 3 cells on phones).
- Click it to toggle edit mode. The ball moves with `elastic.out(0.5, 0.5)` over 0.5 s.
- Drag it: more than 2 px cancels the click, and on release, past halfway means on.
- Past either end it is a **rubber band**: the overshoot is damped by `1 / (1 + overshoot × 0.9)`, the track grows longer and thinner by the same factor, and the ball shrinks to match. The ball leads by `0.2 × its width × progress`.
- Pull it more than **4 track lengths** away and it breaks free. Release it and it drops into the page with your pointer's speed (from the last five samples), and a new sunflower grows back in the switch.
- **The hint:** 3.5 s after load, "Pull the sunflower" appears under the switch with a drawn arrow. Every 7 s the sunflower tugs against the track. Both stop for good once the visitor has thrown one (saved in the browser).

### Sunflower physics (`lib/physics.ts`, `components/physics/Garden.tsx`)

| | |
| --- | --- |
| Gravity | 2000 px/s² × board width ÷ 1440 (doubled on phones) |
| Bounce | 0.8 against cards, walls and each other |
| Air | 0.0005 speed lost per frame at 60 fps |
| Friction | 0.03 along surfaces; sunflowers roll and spin from it |
| Cards | rounded rectangles at their real angle and scale, corner radius from the CSS. Re-read 30 times a second with their speed and spin, so dragging a card bats flowers away. Plain text cards collide by their lines of text. |
| World | page-sized, with a floor at the page bottom and walls at both sides. No ceiling. |
| Limits | 60 flowers (30 on phones). The oldest shrinks away. |
| Grab | press a flower to hold it on a spring (stiffness 420, damping 28), then throw it |
| Steps | 3 substeps per frame. The loop sleeps once every flower has rested for 1.5 s and wakes when a card moves. |

The flowers are DOM elements: an SVG head that spins, with a separate shading layer that doesn't, so the light stays at the top left while they roll.

### "Do not press" (`lib/blast.ts`)

A blast centred on the button:

1. The button squashes to 0.88 and springs back, its label reads "Oops.", and phones buzz.
2. A flash and two shock rings (edit colour, then petal pink) spread from the button.
3. The shock front travels at 2,600 px/s, so near cards move first.
4. Every card is pushed straight away from the button with a slight upward lift. Push falls off as `(1 − d / R)²`, with R = 1.1 × the larger screen side: next to the button about 17 cells, a screen away under 1. Each card turns 4°–30° and settles with `expo.out` over 0.95 s.
5. Cards rattle for half a second (nine 50 ms kicks on a curve that peaks at the third), and the page shakes from the blast point (14 steps, 1.1% of the screen width, ±0.8°).
6. Seven sunflowers burst up out of the button and land on the scattered cards.
7. Nothing snaps back: the header shows Tidy up, and Save keeps the mess as a link.

Cards stay on the board: their centre stays a cell in from either side and below the top.

### Page transitions (`components/motion/PageTransitions.tsx`)

Internal links are plain `<a>` tags, which this intercepts (and prefetches on hover).

1. **Leave:** the current page is copied into a fixed layer on top (canvas pixels included), every card's rect is recorded, edit mode closes and any sunflowers shrink away.
2. **Enter** (0.8 s, the studio spring): a card with the same id on both pages tweens from its old rect (x, y, width, height) to its new one. A card that starts or ends off screen travels to or from 2 cells past the edge, so nothing streaks across the page.
3. Cards only on the old page slide off to their nearest side, plus 10% of the screen. Cards only on the new page slide in from their nearest side.
4. **Opening an arrangement:** the clicked card and the arrangement's picture fly together as the two faces of one card, turning 180° on X over 1 s.
5. On an arrangement page the switch becomes a ✕. Going back restores where you had scrolled to.
6. With reduced motion the frozen page simply fades out over 0.25 s.

### Info notes (`components/cards/InfoNote.tsx`)

The "i" on each arrangement card measures the note's open size first, then tweens width, height and corner radius from the 1-cell button over 0.5 s. The text fades in from 30% of the way. Esc closes it and focus moves to the close button and back.

### Header and menu

A white pill slides under the current page with a CSS `linear()` spring. On phones the menu tucks into a dot while you scroll down and comes back when you scroll up or tap it, and the switch moves to the bottom centre. Save appears on the switch's left and Tidy up on its right. They hang off its sides, so the switch itself never shifts.

Anything GSAP moves or shakes (the sunflower, the menu, the switch group) is centred with auto margins, never with CSS `translate`: GSAP folds `translate` into its own transform and clears it, which would knock those elements off centre the first time they move.

## Placeholder photos

`src/lib/blooms.ts` draws flowers with one light source at the top left:

- Every bloom in a bouquet, vase or arch sits on a dome with its own surface normal, so blooms facing the light are brighter, while edge blooms are smaller, turned away and drawn first.
- Inside a bloom, each inner ring of petals sits in the shadow of the ring around it, and petals turned towards the light are lighter.
- Leaves have a lit side, a shaded side and a midrib.
- Paper wraps, vases and candles carry gradients, objects cast soft shadows on tables and walls, and a vignette and grain finish each picture.
- Pictures draw only when they come near the screen and redraw when their size changes.

## Accessibility and performance

- All text is HTML; canvases carry `aria-label`s.
- Every card is reachable and movable by keyboard in Arrange mode, and the switch has `aria-pressed`.
- Reduced motion turns off smooth scroll and page-change movement, the hint's tug, the blast's shake, flash and flower burst. Cards move only a little and quickly.
- Lenis runs only on mouse and trackpad devices, with lerp 0.12.
- The physics loop runs only while flowers move, and placeholders draw only near the screen.
- Cards pushed past the side of the board are clipped rather than widening the page.

## Before launch

- Replace the drawn placeholders with the client's photos (`type: "image"` in `site.ts`).
- Replace every address, phone number, email, price, opening hour, venue and testimonial in `site.ts`.
- **The enquiry form does not send anything.** Connect it to the client's email or booking tool in `components/cards/Interactive.tsx`.
- Saved arrangement links are encoded in the URL. If the client wants a gallery of visitors' arrangements, that needs a small backend.
