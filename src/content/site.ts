/**
 * Every word, number, link, image slot and card position on the site lives here.
 * Swap this file per client; components read from it and nothing else.
 */

/* ───────────────────────── Types ───────────────────────── */

/** Built-in lit flower drawings (see src/lib/blooms.ts). No asset needed. */
export type SceneName = "bouquet" | "vase" | "stem" | "wreath" | "installation" | "table" | "workshop" | "map";

/** Colour sets for the drawn flowers. */
export type FlowerPalette = "blush" | "meadow" | "citrus" | "berry" | "white" | "ochre" | "tulip" | "coral";

export type Media =
  | { type: "scene"; scene: SceneName; palette?: FlowerPalette; seed?: number; alt: string }
  | { type: "image"; src: string; alt: string };

/**
 * Where a card sits on the square grid: [column, row, width, height], counted in cells from 1.
 * The desktop grid is 61 cells across, the phone grid 35 (see --cells in globals.css).
 */
export type Place = [number, number, number, number];

/** Card background, from the colour block in globals.css. */
export type Tone = "card" | "petal" | "stem" | "ink" | "edit" | "ground";

export type Link = { label: string; href: string };

/** z: stacking order on the page (default 2). Higher sits on top of overlapping cards. */
type At = { id: string; lg: Place; sm: Place; z?: number };

export type Block = At &
  (
    | { kind: "arrangement"; slug: string }
    | { kind: "text"; tone: Tone; size: "xl" | "l" | "m"; eyebrow?: string; title?: string; body?: string; link?: Link }
    | { kind: "list"; tone: Tone; title: string; items: { label: string; value?: string }[]; note?: string }
    | { kind: "photo"; media: Media; caption?: string; tone?: Tone }
    | { kind: "quote"; tone: Tone; quote: string; by: string }
    | { kind: "price"; tone: Tone; title: string; from: string; body: string; items: string[] }
    | { kind: "step"; tone: Tone; step: string; title: string; body: string; arrange?: string }
    | { kind: "cta"; tone: Tone; title: string; body: string; link?: Link; arrange?: string }
    | { kind: "hours" }
    | { kind: "danger" }
    | { kind: "map" }
    | { kind: "form" }
    | { kind: "contact" }
    | { kind: "faq"; title: string; items: { q: string; a: string }[] }
    | { kind: "footer" }
  );

export type Arrangement = {
  slug: string;
  name: string;
  /** Short line under the name on the detail page */
  type: string;
  media: Media;
  summary: string;
  description: string;
  stems: string[];
  season: string;
  /** Lowest price, shown on the card note */
  from: string;
  sizes: { label: string; price: string; note: string }[];
};

/* ───────────────────────── Business ───────────────────────── */

export const site = {
  name: "VidaKai Flowers",
  shortName: "VidaKai",
  tagline: "Floral studio in Ghent",
  description:
    "VidaKai Flowers is a floral studio and shop in Ghent. Bouquets, wedding flowers and installations made from what is in season this week.",
  email: "hello@vidakai-flowers.example",
  phone: "+32 9 000 00 00",
  address: ["VidaKai Flowers", "Korte Bloemstraat 7", "9000 Ghent, Belgium"],
  mapLabel: "Korte Bloemstraat 7, two minutes from the Vrijdagmarkt",

  nav: [
    { label: "Studio", href: "/" },
    { label: "Arrangements", href: "/arrangements" },
    { label: "Weddings", href: "/weddings" },
    { label: "Visit", href: "/visit" },
  ] as Link[],

  hours: {
    title: "Opening hours",
    days: [
      { label: "Monday", value: "Closed" },
      { label: "Tuesday", value: "9:00 – 18:00" },
      { label: "Wednesday", value: "9:00 – 18:00" },
      { label: "Thursday", value: "9:00 – 19:00" },
      { label: "Friday", value: "9:00 – 19:00" },
      { label: "Saturday", value: "8:30 – 17:00" },
      { label: "Sunday", value: "9:00 – 13:00" },
    ],
    note: "Market stall on the Vrijdagmarkt every Friday morning.",
  },

  /** The edit mode. Turn it off for a client who wants a still page. */
  arrange: {
    enabled: true,
    switchLabel: "Arrange the page",
    hint: "Pull the sunflower",
    /** Shown next to the switch until the visitor has thrown one sunflower */
    hintShowAfterMs: 3500,
    save: {
      button: "Save this arrangement",
      title: "Save your arrangement",
      body: "Give it a name. You get a link that opens the page exactly as you left it. Send it to us with an enquiry, or to whoever you are planning with.",
      placeholder: "Name your arrangement",
      submit: "Make the link",
      done: "Your link",
      copy: "Copy link",
      copied: "Copied",
      send: { label: "Send it with an enquiry", href: "/visit#enquire" },
      close: "Close",
    },
    reset: "Tidy up the page",
    close: "Back to all arrangements",
  },

  /** The "do not press" button on the Studio page */
  danger: {
    label: "Do not press",
    pressed: "Oops.",
    note: "Pressing it knocks the cards about. The tidy-up button in the header puts them back.",
  },

  contact: {
    title: "Ask us anything",
    phoneLabel: "Call the shop",
    emailLabel: "Write to us",
    replyNote: "We answer within one working day.",
  },

  form: {
    id: "enquire",
    title: "Send an enquiry",
    fields: {
      name: "Your name",
      email: "Email",
      date: "Date needed",
      kind: "What is it for?",
      kinds: ["A bouquet", "A wedding", "An event or shop window", "A workshop", "Something else"],
      message: "Tell us about it",
      link: "Your arrangement link (optional)",
      linkHint: "Saved an arrangement on this site? It is filled in for you.",
    },
    submit: "Send enquiry",
    /** This template has no server. Wire the form to the client's email or booking tool before launch. */
    sent: "Thank you. This demo does not send anything yet, so please write to hello@vidakai-flowers.example.",
  },

  footer: {
    copyright: "© 2026 VidaKai Flowers",
    links: [
      { label: "Instagram", href: "https://www.instagram.com/" },
      { label: "Privacy", href: "/visit#faq" },
    ] as Link[],
    credit: "Template by VidaKai Studio",
  },

  /* ───────────────────────── Arrangements ───────────────────────── */

  arrangements: [
    {
      slug: "meadow",
      name: "Meadow",
      type: "Hand-tied bouquet",
      media: { type: "scene", scene: "bouquet", palette: "meadow", seed: 11, alt: "Loose bouquet of cosmos, scabious and grasses in kraft paper" },
      summary: "Loose and airy, like an armful picked on a walk.",
      description: "Our most asked-for bouquet. Cosmos, scabious and wild carrot with grasses for movement. It changes every week with what our growers bring in.",
      stems: ["Cosmos", "Scabious", "Wild carrot", "Feather grass", "Sweet pea (in season)"],
      season: "June to October",
      from: "€45",
      sizes: [
        { label: "Small", price: "€45", note: "about 15 stems" },
        { label: "Medium", price: "€65", note: "about 25 stems" },
        { label: "Large", price: "€90", note: "about 40 stems" },
      ],
    },
    {
      slug: "peony",
      name: "Peony cloud",
      type: "Hand-tied bouquet",
      media: { type: "scene", scene: "bouquet", palette: "blush", seed: 23, alt: "Round bouquet of blush peonies and garden roses" },
      summary: "Blush peonies and garden roses, packed round.",
      description: "Only for the six weeks peonies are around. Big blooms in blush and cream, garden roses and a little lady's mantle.",
      stems: ["Peony 'Sarah Bernhardt'", "Garden rose", "Lady's mantle", "Astrantia"],
      season: "Mid May to late June",
      from: "€55",
      sizes: [
        { label: "Small", price: "€55", note: "5 peonies" },
        { label: "Medium", price: "€80", note: "9 peonies" },
        { label: "Large", price: "€120", note: "15 peonies" },
      ],
    },
    {
      slug: "sunday",
      name: "Sunday market",
      type: "Wrapped bunch",
      media: { type: "scene", scene: "stem", palette: "tulip", seed: 5, alt: "A wrapped bunch of tulips lying on paper" },
      summary: "One kind of flower, lots of it, wrapped in paper.",
      description: "A single variety, bought that morning at the auction and wrapped simply. The cheapest way to fill a room.",
      stems: ["One variety, chosen on the day"],
      season: "All year",
      from: "€25",
      sizes: [
        { label: "Bunch", price: "€25", note: "20 stems" },
        { label: "Double", price: "€45", note: "40 stems" },
      ],
    },
    {
      slug: "citrus",
      name: "Citrus",
      type: "Vase arrangement",
      media: { type: "scene", scene: "vase", palette: "citrus", seed: 41, alt: "Sunflowers and mimosa in a pale ceramic vase" },
      summary: "Sunflowers, mimosa and orange ranunculus.",
      description: "Delivered in one of our ceramic vases, made for us by a potter in Kortrijk. Keep the vase; bring it back for a refill and we take €10 off.",
      stems: ["Sunflower", "Mimosa", "Ranunculus", "Craspedia"],
      season: "February to September",
      from: "€70",
      sizes: [
        { label: "Medium", price: "€70", note: "with vase" },
        { label: "Large", price: "€110", note: "with vase" },
        { label: "Refill", price: "€55", note: "bring your vase" },
      ],
    },
    {
      slug: "ranunculus",
      name: "Butter",
      type: "Hand-tied bouquet",
      media: { type: "scene", scene: "bouquet", palette: "coral", seed: 7, alt: "Bouquet of coral and cream ranunculus" },
      summary: "Ranunculus in coral, apricot and cream.",
      description: "Layered, papery ranunculus from Italian growers, with a little ruscus to hold the shape.",
      stems: ["Ranunculus", "Ruscus", "Spray rose"],
      season: "January to May",
      from: "€50",
      sizes: [
        { label: "Small", price: "€50", note: "12 stems" },
        { label: "Medium", price: "€70", note: "20 stems" },
        { label: "Large", price: "€95", note: "30 stems" },
      ],
    },
    {
      slug: "white-garden",
      name: "White garden",
      type: "Vase arrangement",
      media: { type: "scene", scene: "vase", palette: "white", seed: 17, alt: "White roses, lisianthus and eucalyptus in a low bowl" },
      summary: "All white and green, for calm rooms and condolences.",
      description: "White roses, lisianthus and phlox with eucalyptus. We send this one for sympathy orders with a handwritten card.",
      stems: ["Rose", "Lisianthus", "Phlox", "Eucalyptus", "Gypsophila"],
      season: "All year",
      from: "€65",
      sizes: [
        { label: "Medium", price: "€65", note: "in a low bowl" },
        { label: "Large", price: "€95", note: "in a low bowl" },
      ],
    },
    {
      slug: "berry",
      name: "Dahlia dark",
      type: "Hand-tied bouquet",
      media: { type: "scene", scene: "bouquet", palette: "berry", seed: 31, alt: "Deep red dahlias with dark foliage" },
      summary: "Dahlias in wine and plum with dark leaves.",
      description: "Late summer dahlias from a grower in Lochristi, with smoke bush and dark leaves.",
      stems: ["Dahlia", "Smoke bush", "Scabious", "Copper beech"],
      season: "August to October",
      from: "€55",
      sizes: [
        { label: "Small", price: "€55", note: "7 dahlias" },
        { label: "Medium", price: "€75", note: "12 dahlias" },
      ],
    },
    {
      slug: "tulip",
      name: "Parrot tulips",
      type: "Wrapped bunch",
      media: { type: "scene", scene: "stem", palette: "coral", seed: 13, alt: "Frilled parrot tulips in coral" },
      summary: "Frilly parrot tulips that keep opening.",
      description: "Parrot tulips open wider every day. Cut them short and they will fill a vase on their own.",
      stems: ["Parrot tulip"],
      season: "March to May",
      from: "€30",
      sizes: [
        { label: "Bunch", price: "€30", note: "15 stems" },
        { label: "Double", price: "€55", note: "30 stems" },
      ],
    },
    {
      slug: "ochre",
      name: "Ochre",
      type: "Dried bouquet",
      media: { type: "scene", scene: "bouquet", palette: "ochre", seed: 53, alt: "Dried bouquet of grasses, statice and strawflowers" },
      summary: "Dried flowers that last the winter.",
      description: "Bunny tails, strawflowers, statice and oats, dried in our back room. Keep it out of direct sun and it lasts a year.",
      stems: ["Strawflower", "Statice", "Bunny tail grass", "Oats", "Dried hydrangea"],
      season: "All year",
      from: "€40",
      sizes: [
        { label: "Small", price: "€40", note: "posy" },
        { label: "Medium", price: "€60", note: "bouquet" },
      ],
    },
    {
      slug: "wreath",
      name: "Door wreath",
      type: "Wreath",
      media: { type: "scene", scene: "wreath", palette: "white", seed: 3, alt: "Wreath of eucalyptus and white flowers on a wall" },
      summary: "Eucalyptus and seasonal flowers on a willow ring.",
      description: "Made on a willow ring we weave ourselves. Fresh in summer, dried and evergreen in winter. Hangs on a ribbon.",
      stems: ["Eucalyptus", "Olive", "Seasonal flowers", "Willow ring"],
      season: "All year",
      from: "€75",
      sizes: [
        { label: "35 cm", price: "€75", note: "door" },
        { label: "50 cm", price: "€110", note: "large door or wall" },
      ],
    },
    {
      slug: "table",
      name: "Long table",
      type: "Table arrangement",
      media: { type: "scene", scene: "table", palette: "blush", seed: 61, alt: "A long low arrangement down the middle of a set dinner table" },
      summary: "Low, long flowers for dinners and receptions.",
      description: "Built in trays so it lines a table without blocking faces. Priced per metre, set up and collected by us.",
      stems: ["Garden rose", "Sweet pea", "Jasmine vine", "Olive"],
      season: "All year",
      from: "€85 / m",
      sizes: [
        { label: "Per metre", price: "€85", note: "set up included" },
        { label: "Candles", price: "€6", note: "per candle, glass included" },
      ],
    },
    {
      slug: "bridal",
      name: "Bridal",
      type: "Wedding bouquet",
      media: { type: "scene", scene: "bouquet", palette: "white", seed: 71, alt: "A trailing bridal bouquet in white and cream" },
      summary: "A trailing bouquet made around your day.",
      description: "Every bridal bouquet starts with a visit to the studio. We match it to the dress, the season and the venue. Buttonholes to match from €15.",
      stems: ["Garden rose", "Sweet pea", "Jasmine", "Clematis", "Smilax"],
      season: "All year",
      from: "€180",
      sizes: [
        { label: "Bouquet", price: "€180", note: "trailing" },
        { label: "Bridesmaid", price: "€70", note: "posy" },
        { label: "Buttonhole", price: "€15", note: "each" },
      ],
    },
    {
      slug: "arch",
      name: "Ceremony arch",
      type: "Installation",
      media: { type: "scene", scene: "installation", palette: "blush", seed: 83, alt: "A flower arch over a ceremony aisle" },
      summary: "A cloud of flowers over the aisle.",
      description: "Built on our own frame and moved to the reception after the ceremony, so you pay for the flowers once.",
      stems: ["Seasonal mix", "Foam-free, on moss and chicken wire"],
      season: "All year",
      from: "€1,200",
      sizes: [
        { label: "Half arch", price: "€1,200", note: "one side" },
        { label: "Full arch", price: "€2,100", note: "moved to reception" },
      ],
    },
    {
      slug: "weekly",
      name: "Every Friday",
      type: "Subscription",
      media: { type: "scene", scene: "vase", palette: "meadow", seed: 97, alt: "A fresh vase arrangement on a counter" },
      summary: "A fresh bouquet on your desk or counter each week.",
      description: "For homes, offices and restaurants. Delivered Friday morning in Ghent, we take last week's away. Pause any time.",
      stems: ["The week's market choice"],
      season: "All year",
      from: "€39 / week",
      sizes: [
        { label: "Home", price: "€39", note: "per week" },
        { label: "Counter", price: "€65", note: "per week" },
        { label: "Restaurant", price: "€140", note: "per week, three vases" },
      ],
    },
  ] as Arrangement[],

  /* ───────────────────────── Pages ───────────────────────── */

  pages: {
    studio: {
      path: "/",
      title: "Studio",
      blocks: [
        {
          id: "studio-intro",
          kind: "text",
          tone: "ground",
          size: "xl",
          lg: [3, 6, 33, 10],
          sm: [2, 8, 33, 19],
          title: "Flowers from this week, arranged in Ghent.",
          body: "We are a floral studio and shop on Korte Bloemstraat. Bouquets, wedding flowers and shop windows, made from what our growers cut a few days ago.",
        },
        { id: "arr-meadow", kind: "arrangement", slug: "meadow", lg: [41, 6, 18, 22], sm: [10, 30, 25, 30] },
        {
          id: "this-week",
          kind: "list",
          tone: "stem",
          lg: [5, 19, 16, 16],
          sm: [2, 63, 22, 27],
          z: 3,
          title: "In the shop this week",
          items: [
            { label: "Cosmos", value: "Lochristi" },
            { label: "Sweet pea", value: "Kortrijk" },
            { label: "Garden rose", value: "Aalst" },
            { label: "Scabious", value: "Lochristi" },
            { label: "Feather grass", value: "our garden" },
          ],
          note: "Most of our flowers are grown within 40 km.",
        },
        { id: "arr-peony", kind: "arrangement", slug: "peony", lg: [24, 21, 13, 13], sm: [20, 93, 15, 15], z: 3 },
        // Tucked under a card with only a sliver showing, to make people curious: on desktop one cell
        // peeks out right of Peony cloud (first screen); on phones its bottom shows under "In the shop this week"
        { id: "do-not-press", kind: "danger", lg: [28, 23, 10, 10], sm: [6, 78, 14, 14], z: 2 },
        {
          id: "same-day",
          kind: "text",
          tone: "petal",
          size: "m",
          lg: [41, 31, 15, 8],
          sm: [2, 94, 17, 16],
          eyebrow: "Delivery",
          title: "Order before 11:00 for same-day delivery.",
          body: "€9 inside the Ghent ring road.",
        },
        {
          id: "workshop",
          kind: "photo",
          tone: "card",
          media: { type: "scene", scene: "workshop", palette: "meadow", seed: 19, alt: "Stems, twine and scissors laid out on a workshop table" },
          caption: "Saturday workshops · hand-tied bouquets · 2.5 hours · €85 · 8 seats",
          lg: [8, 39, 23, 15],
          sm: [2, 113, 31, 25],
        },
        { id: "arr-sunday", kind: "arrangement", slug: "sunday", lg: [42, 42, 14, 13], sm: [25, 64, 11, 16] },
        { id: "arr-ranunculus", kind: "arrangement", slug: "ranunculus", lg: [35, 58, 15, 19], sm: [4, 142, 24, 30] },
        {
          id: "studio-quote",
          kind: "quote",
          tone: "ink",
          lg: [5, 58, 24, 9],
          sm: [8, 175, 27, 17],
          quote: "They turned a grey Tuesday into the best smelling office in Ghent. We have had flowers every Friday since.",
          by: "Lotte, studio manager at a design office",
        },
        { id: "hours", kind: "hours", lg: [8, 70, 17, 14], sm: [2, 195, 24, 22] },
        {
          id: "studio-arrange",
          kind: "cta",
          tone: "edit",
          lg: [33, 81, 22, 9],
          sm: [6, 220, 29, 18],
          title: "Move anything on this page.",
          body: "Switch on Arrange, then drag, turn and resize the cards. Save it and you get a link to your version.",
          arrange: "Switch on Arrange",
        },
        { id: "footer", kind: "footer", lg: [2, 93, 59, 2], sm: [2, 242, 33, 4] },
      ] as Block[],
    },

    arrangements: {
      path: "/arrangements",
      title: "Arrangements",
      blocks: [
        {
          id: "arr-intro",
          kind: "text",
          tone: "ground",
          size: "l",
          lg: [3, 6, 26, 7],
          sm: [2, 8, 31, 14],
          title: "Arrangements",
          body: "Prices are from, for the smallest size. Everything changes a little with the week's flowers. Press the i on a card for the stems.",
        },
        { id: "arr-meadow", kind: "arrangement", slug: "meadow", lg: [33, 6, 24, 18], sm: [4, 25, 31, 24] },
        { id: "arr-peony", kind: "arrangement", slug: "peony", lg: [5, 16, 15, 15], sm: [2, 52, 18, 18] },
        { id: "arr-sunday", kind: "arrangement", slug: "sunday", lg: [22, 27, 14, 19], sm: [21, 62, 14, 20] },
        { id: "arr-citrus", kind: "arrangement", slug: "citrus", lg: [41, 28, 18, 18], sm: [3, 85, 24, 24] },
        { id: "arr-ranunculus", kind: "arrangement", slug: "ranunculus", lg: [3, 35, 16, 21], sm: [16, 112, 19, 26] },
        { id: "arr-white-garden", kind: "arrangement", slug: "white-garden", lg: [24, 50, 24, 15], sm: [2, 141, 30, 19] },
        { id: "arr-berry", kind: "arrangement", slug: "berry", lg: [50, 52, 10, 15], sm: [4, 163, 14, 20] },
        { id: "arr-tulip", kind: "arrangement", slug: "tulip", lg: [6, 60, 14, 14], sm: [20, 169, 15, 15] },
        { id: "arr-ochre", kind: "arrangement", slug: "ochre", lg: [30, 68, 20, 13], sm: [6, 187, 28, 18] },
        { id: "arr-wreath", kind: "arrangement", slug: "wreath", lg: [8, 78, 18, 18], sm: [2, 208, 22, 22] },
        { id: "arr-table", kind: "arrangement", slug: "table", lg: [33, 85, 26, 14], sm: [8, 233, 27, 15] },
        { id: "arr-bridal", kind: "arrangement", slug: "bridal", lg: [12, 100, 15, 21], sm: [3, 251, 18, 26] },
        { id: "arr-arch", kind: "arrangement", slug: "arch", lg: [31, 103, 28, 17], sm: [5, 280, 30, 18] },
        { id: "arr-weekly", kind: "arrangement", slug: "weekly", lg: [4, 125, 22, 14], sm: [2, 301, 26, 18] },
        {
          id: "arr-order",
          kind: "cta",
          tone: "petal",
          lg: [32, 125, 21, 9],
          sm: [9, 322, 26, 16],
          title: "Need it today?",
          body: "Order before 11:00 by phone or in the shop for same-day delivery in Ghent.",
          link: { label: "Opening hours and address", href: "/visit" },
        },
        { id: "footer", kind: "footer", lg: [2, 143, 59, 2], sm: [2, 342, 33, 4] },
      ] as Block[],
    },

    weddings: {
      path: "/weddings",
      title: "Weddings",
      blocks: [
        {
          id: "wed-intro",
          kind: "text",
          tone: "ground",
          size: "xl",
          lg: [3, 6, 33, 10],
          sm: [2, 8, 33, 21],
          title: "Weddings and events",
          body: "We take around twenty weddings a year so we can be there on the day. Ceremonies, receptions, shop windows and launches across Flanders.",
        },
        { id: "arr-bridal", kind: "arrangement", slug: "bridal", lg: [41, 6, 16, 22], sm: [12, 32, 23, 30] },
        {
          id: "wed-step-1",
          kind: "step",
          tone: "card",
          lg: [5, 19, 15, 11],
          sm: [2, 65, 21, 19],
          step: "First",
          title: "Come to the studio",
          body: "An hour with tea and whatever is in season. Bring photos, fabric, the invitation.",
        },
        {
          id: "wed-step-2",
          kind: "step",
          tone: "edit",
          lg: [22, 23, 15, 12],
          sm: [14, 87, 21, 21],
          step: "Then",
          title: "Build a mood board here",
          body: "Switch on Arrange and move our work around until it looks like your day. Save it and send us the link.",
          arrange: "Start arranging",
        },
        {
          id: "wed-step-3",
          kind: "step",
          tone: "card",
          lg: [39, 31, 15, 11],
          sm: [2, 111, 21, 19],
          step: "On the day",
          title: "We set up and clear away",
          body: "Two of us arrive at the venue in the morning and come back for the vases at night.",
        },
        { id: "arr-arch", kind: "arrangement", slug: "arch", lg: [3, 37, 28, 17], sm: [4, 133, 31, 20] },
        {
          id: "pkg-ceremony",
          kind: "price",
          tone: "petal",
          lg: [35, 46, 13, 15],
          sm: [2, 156, 17, 24],
          title: "Ceremony",
          from: "from €650",
          body: "For small weddings and town halls.",
          items: ["Bridal bouquet", "4 buttonholes", "2 aisle arrangements"],
        },
        {
          id: "pkg-wedding",
          kind: "price",
          tone: "stem",
          lg: [50, 45, 10, 18],
          sm: [19, 162, 16, 27],
          title: "Full day",
          from: "from €2,400",
          body: "Ceremony to dinner.",
          items: ["Everything in Ceremony", "Table flowers for 60", "Arch moved to dinner", "Set up and clearing"],
        },
        {
          id: "pkg-install",
          kind: "price",
          tone: "card",
          lg: [8, 57, 15, 12],
          sm: [4, 192, 22, 20],
          title: "Events and windows",
          from: "on quote",
          body: "Launches, shop windows and hotel lobbies.",
          items: ["Site visit and sketch", "Foam-free installations"],
        },
        { id: "arr-table", kind: "arrangement", slug: "table", lg: [27, 65, 21, 14], sm: [6, 215, 29, 17] },
        {
          id: "wed-quote",
          kind: "quote",
          tone: "ink",
          lg: [50, 67, 11, 16],
          sm: [2, 235, 27, 18],
          quote: "We sent a link of their page moved around into our colours. They built exactly that.",
          by: "Sanne and Jonas, married in Bruges",
        },
        {
          id: "wed-venues",
          kind: "list",
          tone: "card",
          lg: [4, 73, 19, 10],
          sm: [10, 256, 25, 17],
          title: "Venues we know well",
          items: [
            { label: "Castle of Ooidonk", value: "Deinze" },
            { label: "Het Pand", value: "Ghent" },
            { label: "Abdij van Roosenberg", value: "Waasmunster" },
            { label: "Your own garden", value: "anywhere" },
          ],
        },
        {
          id: "wed-cta",
          kind: "cta",
          tone: "edit",
          lg: [27, 82, 22, 9],
          sm: [2, 280, 30, 17],
          title: "Tell us the date first.",
          body: "Saturdays from May to September book up about a year ahead.",
          link: { label: "Send an enquiry", href: "/visit#enquire" },
        },
        { id: "footer", kind: "footer", lg: [2, 95, 59, 2], sm: [2, 301, 33, 4] },
      ] as Block[],
    },

    visit: {
      path: "/visit",
      title: "Visit",
      blocks: [
        {
          id: "visit-intro",
          kind: "text",
          tone: "ground",
          size: "xl",
          lg: [3, 6, 30, 9],
          sm: [2, 8, 33, 17],
          title: "Visit the shop",
          body: "Come in, smell everything, and leave with a bunch wrapped while you wait.",
        },
        {
          id: "address",
          kind: "list",
          tone: "card",
          lg: [36, 6, 13, 11],
          sm: [2, 28, 21, 17],
          title: "Find us",
          items: [
            { label: "Korte Bloemstraat 7" },
            { label: "9000 Ghent, Belgium" },
            { label: "Tram 1 and 4 · Gravensteen" },
          ],
        },
        { id: "hours", kind: "hours", lg: [51, 8, 10, 16], sm: [14, 48, 21, 23] },
        { id: "map", kind: "map", lg: [3, 18, 30, 20], sm: [2, 74, 33, 24] },
        { id: "enquire", kind: "form", lg: [36, 27, 23, 33], sm: [2, 101, 33, 46] },
        { id: "contact", kind: "contact", lg: [6, 41, 17, 11], sm: [4, 150, 25, 15] },
        {
          id: "delivery",
          kind: "list",
          tone: "petal",
          lg: [9, 55, 20, 12],
          sm: [10, 168, 25, 16],
          title: "Delivery",
          items: [
            { label: "Inside the ring road", value: "€9" },
            { label: "Ghent and around", value: "€14" },
            { label: "Rest of Flanders", value: "€25" },
          ],
          note: "Same day if you order before 11:00.",
        },
        {
          id: "faq",
          kind: "faq",
          lg: [4, 70, 30, 14],
          sm: [2, 187, 33, 24],
          title: "Questions",
          items: [
            { q: "How long do your flowers last?", a: "Five to ten days. Recut the stems and change the water every two days." },
            { q: "Do you use floral foam?", a: "No. Installations are built on moss, chicken wire and water tubes." },
            { q: "Can I choose the flowers?", a: "Tell us colours and a mood. We pick from what is best that week." },
            { q: "What about my data?", a: "We keep your details only to answer and deliver your order." },
          ],
        },
        {
          id: "window",
          kind: "photo",
          tone: "card",
          media: { type: "scene", scene: "vase", palette: "berry", seed: 29, alt: "This week's arrangement in the shop window" },
          caption: "In the window this week",
          lg: [39, 64, 19, 19],
          sm: [6, 214, 24, 25],
        },
        { id: "footer", kind: "footer", lg: [2, 88, 59, 2], sm: [2, 242, 33, 4] },
      ] as Block[],
    },
  },

  /** Card positions on every arrangement page. {slug} cards keep their id so they fly in from the list. */
  detail: {
    media: { lg: [3, 6, 34, 26], sm: [2, 8, 33, 30] } as { lg: Place; sm: Place },
    title: { lg: [40, 6, 19, 10], sm: [2, 41, 33, 22] } as { lg: Place; sm: Place },
    stems: { lg: [40, 19, 19, 12], sm: [2, 66, 25, 22] } as { lg: Place; sm: Place },
    sizes: { lg: [3, 35, 22, 11], sm: [8, 91, 27, 20] } as { lg: Place; sm: Place },
    enquire: { lg: [28, 35, 16, 9], sm: [2, 114, 24, 16] } as { lg: Place; sm: Place },
    next: { lg: [47, 34, 12, 14], sm: [14, 133, 21, 24] } as { lg: Place; sm: Place },
    footer: { lg: [2, 50, 59, 2], sm: [2, 161, 33, 4] } as { lg: Place; sm: Place },
    labels: {
      stems: "Stems",
      season: "Season",
      sizes: "Sizes and prices",
      delivery: "Delivery in Ghent from €9, same day before 11:00.",
      enquireTitle: "Want this one?",
      enquireBody: "Call the shop or send an enquiry. We confirm the flowers with you.",
      enquireLink: "Send an enquiry",
      next: "Next",
    },
  },

  notFound: {
    title: "This page has wilted.",
    link: { label: "Back to the studio", href: "/" },
  },
};

export type PageKey = keyof typeof site.pages;

export const arrangementBySlug = (slug: string) => site.arrangements.find((a) => a.slug === slug);
