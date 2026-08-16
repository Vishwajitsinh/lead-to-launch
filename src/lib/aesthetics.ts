import type { AestheticName } from "./types";

/**
 * Aesthetic families a generated site can be built in.
 *
 * A dental clinic and a welding workshop should not come out of the same
 * template with a different accent colour. Each family changes the structural
 * decisions that actually read as "designed": surface treatment, corner radius,
 * type scale and weight, hero composition, and section rhythm.
 *
 * The model picks the family by name; the values below are fixed here, so a
 * weak model cannot produce an incoherent page.
 */
export interface Aesthetic {
  label: string;
  /** What the family is for, shown to the model when it chooses. */
  suits: string;
  /** Card and panel treatment. */
  surface: "flat" | "bordered" | "glass" | "slab";
  /** One radius for the whole page (shape consistency). */
  radius: number;
  /** Radius for interactive elements. Pills or matched to the card scale. */
  buttonRadius: number;
  display: {
    family: string;
    weight: number;
    tracking: string;
    /** clamp() bounds for the hero headline. */
    size: [string, string, string];
    transform: "none" | "uppercase";
  };
  body: { family: string; size: string };
  /** Hero composition. */
  hero: "split" | "overlay" | "stacked";
  /**
   * Some families are designed in one mode and lose their character in the
   * other. Those stamp the theme; the rest follow the visitor's system setting.
   */
  defaultTheme?: "dark" | "light";
  /** Vertical rhythm between sections. */
  rhythm: { section: string; hero: string };
  /**
   * Section architecture. Order and block variant both change per family, so
   * two niches do not come out as the same wireframe in different colours.
   */
  layout: SectionSpec[];
  /** Extra CSS appended after the base sheet. */
  css: string;
}

export type SectionSpec =
  | { kind: "proof"; variant: "strip" | "inline" }
  | {
      kind: "services";
      /** bento is reserved for families where tiles genuinely suit. */
      variant: "bento" | "rows" | "index" | "alternating" | "spec";
    }
  | { kind: "reviews"; variant: "bento" | "columns" | "rail" | "lead" | "ticker" }
  | { kind: "faq"; variant: "accordion" | "columns" }
  | { kind: "visit"; variant: "split" | "centered" };

const SANS = `ui-sans-serif, system-ui, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif`;
const MONO = `ui-monospace, "Cascadia Mono", "SF Mono", Menlo, Consolas, monospace`;
// Georgia and Iowan ship on every target platform, so an editorial page keeps
// its voice without a webfont request. Deliberately not Fraunces.
const SERIF = `"Iowan Old Style", Georgia, "Times New Roman", serif`;

const DEFINED: Record<string, Aesthetic> = {
  clinical: {
    label: "Clinical minimal",
    suits: "Dentists, doctors, diagnostic labs, physiotherapy, opticians. Calm, precise, nothing decorative.",
    surface: "bordered",
    radius: 14,
    buttonRadius: 999,
    display: { family: SANS, weight: 620, tracking: "-0.03em", size: ["2rem", "4.2vw", "3.2rem"], transform: "none" },
    body: { family: SANS, size: "16px" },
    hero: "split",
    rhythm: { section: "72px", hero: "72px" },
    // Read like a clinic sheet: facts up front, treatments as plain rows,
    // patient words in quiet columns.
    layout: [
      { kind: "proof", variant: "strip" },
      { kind: "services", variant: "rows" },
      { kind: "reviews", variant: "columns" },
      { kind: "faq", variant: "accordion" },
      { kind: "visit", variant: "split" },
    ],
    css: `
  .cell, .rv { box-shadow: none; }
  .section-title { font-weight: 620; }
  .stat-value { font-weight: 640; }`,
  },

  glass: {
    label: "Soft glass",
    suits: "Salons, spas, wellness studios, aesthetic clinics, interior designers. Premium, light, layered.",
    surface: "glass",
    radius: 20,
    buttonRadius: 999,
    display: { family: SANS, weight: 600, tracking: "-0.032em", size: ["2.1rem", "4.6vw", "3.5rem"], transform: "none" },
    body: { family: SANS, size: "16.5px" },
    hero: "overlay",
    rhythm: { section: "84px", hero: "0px" },
    // Tiles suit this family: the panels are the material.
    layout: [
      { kind: "proof", variant: "strip" },
      { kind: "services", variant: "bento" },
      { kind: "reviews", variant: "rail" },
      { kind: "faq", variant: "accordion" },
      { kind: "visit", variant: "split" },
    ],
    css: `
  /* Frosted panels over a soft accent wash. Solid fallback below. */
  body::before {
    content: ""; position: fixed; inset: 0; z-index: -1; pointer-events: none;
    background:
      radial-gradient(60% 50% at 12% 8%, color-mix(in srgb, var(--accent) 22%, transparent), transparent 70%),
      radial-gradient(50% 45% at 92% 22%, color-mix(in srgb, var(--accent) 14%, transparent), transparent 70%);
  }
  .cell, .rv, .stat {
    background: color-mix(in srgb, var(--surface) 62%, transparent);
    backdrop-filter: blur(18px) saturate(150%);
    -webkit-backdrop-filter: blur(18px) saturate(150%);
    border: 1px solid color-mix(in srgb, var(--fg) 10%, transparent);
    box-shadow: inset 0 1px 0 color-mix(in srgb, #fff 22%, transparent);
  }
  .nav { background: color-mix(in srgb, var(--bg) 62%, transparent); }
  @media (prefers-reduced-transparency: reduce) {
    .cell, .rv, .stat { background: var(--surface); backdrop-filter: none; -webkit-backdrop-filter: none; }
  }`,
  },

  industrial: {
    label: "Industrial utility",
    suits: "Plumbers, electricians, garages, workshops, builders, pest control. Direct, sturdy, no frills.",
    surface: "slab",
    radius: 4,
    buttonRadius: 4,
    display: { family: SANS, weight: 760, tracking: "-0.02em", size: ["2rem", "4.6vw", "3.4rem"], transform: "uppercase" },
    body: { family: SANS, size: "16px" },
    hero: "split",
    rhythm: { section: "64px", hero: "56px" },
    // A rate card, not a gallery: services as a spec list, quotes on a ticker.
    layout: [
      { kind: "proof", variant: "strip" },
      { kind: "services", variant: "spec" },
      { kind: "reviews", variant: "ticker" },
      { kind: "faq", variant: "columns" },
      { kind: "visit", variant: "split" },
    ],
    css: `
  .cell, .rv, .stat { border-width: 2px; }
  .btn { font-weight: 700; letter-spacing: .01em; text-transform: uppercase; font-size: .88rem; }
  .brand { text-transform: uppercase; letter-spacing: .02em; font-weight: 760; }
  .stat-value, .rv-score { font-family: ${MONO}; font-weight: 700; }
  .section-title { text-transform: uppercase; letter-spacing: -0.01em; font-weight: 760; }
  .proof-grid { border-width: 2px; }`,
  },

  hospitality: {
    label: "Warm hospitality",
    suits: "Cafes, restaurants, bakeries, caterers, tiffin services. Photography-led, appetising, generous.",
    surface: "flat",
    radius: 22,
    buttonRadius: 999,
    display: { family: SANS, weight: 600, tracking: "-0.03em", size: ["2.2rem", "5vw", "3.6rem"], transform: "none" },
    body: { family: SANS, size: "16.5px" },
    hero: "stacked",
    rhythm: { section: "80px", hero: "48px" },
    // People choose where to eat on other people's word, so the reviews come
    // before the menu, and the menu alternates with photography.
    layout: [
      { kind: "reviews", variant: "rail" },
      { kind: "services", variant: "alternating" },
      { kind: "proof", variant: "inline" },
      { kind: "faq", variant: "accordion" },
      { kind: "visit", variant: "split" },
    ],
    css: `
  .cell, .rv { border-color: transparent; background: var(--surface); }
  .cell-photo img { min-height: 260px; }
  .hero-media { border-radius: 26px; }
  .section-lede { font-size: 1.05rem; }`,
  },

  kinetic: {
    label: "High energy",
    suits: "Gyms, fitness studios, coaching centres, sports academies. Loud type, high contrast, momentum.",
    surface: "flat",
    radius: 10,
    buttonRadius: 8,
    display: { family: SANS, weight: 800, tracking: "-0.045em", size: ["2.4rem", "6vw", "4.4rem"], transform: "uppercase" },
    body: { family: SANS, size: "16px" },
    hero: "overlay",
    rhythm: { section: "72px", hero: "0px" },
    // Programme as a numbered index, results on a moving strip.
    layout: [
      { kind: "proof", variant: "strip" },
      { kind: "services", variant: "index" },
      { kind: "reviews", variant: "ticker" },
      { kind: "faq", variant: "columns" },
      { kind: "visit", variant: "split" },
    ],
    css: `
  .hero h1 { line-height: .95; }
  .btn { text-transform: uppercase; font-weight: 750; letter-spacing: .02em; }
  .section-title { text-transform: uppercase; font-weight: 800; letter-spacing: -0.03em; }
  .cell-wash { background: var(--accent); }
  .cell-wash h3, .cell-wash p { color: var(--accent-fg); }
  .stat-value { font-size: 2rem; font-weight: 800; }`,
  },

  editorial: {
    label: "Editorial",
    suits: "Photographers, wedding studios, event planners, boutiques, architects. Where the work is the product and the page is a portfolio.",
    surface: "flat",
    radius: 2,
    buttonRadius: 2,
    display: { family: SERIF, weight: 500, tracking: "-0.02em", size: ["2.3rem", "5vw", "3.8rem"], transform: "none" },
    body: { family: SANS, size: "16px" },
    hero: "stacked",
    rhythm: { section: "96px", hero: "64px" },
    // A publication: one quote carries the credibility, the work is an index,
    // and there is no FAQ because the enquiry is a conversation.
    layout: [
      { kind: "proof", variant: "inline" },
      { kind: "reviews", variant: "lead" },
      { kind: "services", variant: "index" },
      { kind: "visit", variant: "centered" },
    ],
    css: `
  /* Serif display is justified here: the page is a portfolio, and the work
     wants a publication voice rather than a product one. */
  .hero h1 { line-height: 1.06; }
  .section-title { font-family: ${SERIF}; font-weight: 500; }
  .cell, .rv { border-color: transparent; border-top: 1px solid var(--line); border-radius: 0; background: transparent; padding-left: 0; padding-right: 0; }
  .cell-wash { background: var(--wash); padding: 26px; border-top: 0; }
  .cell-photo { padding: 0; border-top: 0; }
  .rv-summary { padding: 26px; border-top: 0; }
  .lede { font-size: 1.16rem; }
  .btn { font-weight: 500; letter-spacing: .01em; }`,
  },
};

/* -------------------------------------------------------------------------
 * Two families built from the reference set the user pointed at:
 * Shadergradient's animated colour fields and Dark.design's dark-first
 * restraint for `aurora`; Minimal.gallery's whitespace discipline and
 * Godly's confidence with scale for `minimal`.
 * ---------------------------------------------------------------------- */

DEFINED.aurora = {
  label: "Aurora gradient",
  suits:
    "Studios, premium consumer brands, wellness, tech-adjacent services. Dark, cinematic, a slow-moving colour field behind glass panels.",
  surface: "glass",
  radius: 18,
  buttonRadius: 999,
  display: { family: SANS, weight: 600, tracking: "-0.04em", size: ["2.4rem", "5.6vw", "4.2rem"], transform: "none" },
  body: { family: SANS, size: "16.5px" },
  hero: "overlay",
  rhythm: { section: "92px", hero: "0px" },
  defaultTheme: "dark",
  // The other family where tiles earn their place: glass panels over the field.
  layout: [
    { kind: "proof", variant: "strip" },
    { kind: "services", variant: "bento" },
    { kind: "reviews", variant: "rail" },
    { kind: "faq", variant: "accordion" },
    { kind: "visit", variant: "centered" },
  ],
  css: `
  /* Shader-style colour field, done as animated CSS radials rather than WebGL
     so the page stays a single file and cheap on a mid-range phone. Only
     background-position animates, which the compositor handles. */
  body::before {
    content: ""; position: fixed; inset: -20%; z-index: -3; pointer-events: none;
    background:
      radial-gradient(38% 42% at 22% 28%, color-mix(in srgb, var(--accent) 62%, transparent), transparent 68%),
      radial-gradient(34% 38% at 78% 18%, color-mix(in srgb, var(--accent) 34%, transparent), transparent 66%),
      radial-gradient(46% 46% at 62% 82%, color-mix(in srgb, var(--accent) 26%, transparent), transparent 70%);
    filter: blur(46px) saturate(140%);
    animation: drift 26s ease-in-out infinite alternate;
  }
  /* Fine grain over the field. Fixed and non-interactive so it never repaints
     with scroll. */
  body::after {
    content: ""; position: fixed; inset: 0; z-index: -2; pointer-events: none; opacity: .32;
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='140' height='140'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3'/%3E%3C/filter%3E%3Crect width='140' height='140' filter='url(%23n)' opacity='.5'/%3E%3C/svg%3E");
  }
  @keyframes drift {
    from { transform: translate3d(-2%, -1%, 0) scale(1); }
    to   { transform: translate3d(3%, 2%, 0) scale(1.08); }
  }
  .cell, .rv, .stat {
    background: color-mix(in srgb, var(--surface) 52%, transparent);
    backdrop-filter: blur(22px) saturate(160%);
    -webkit-backdrop-filter: blur(22px) saturate(160%);
    border: 1px solid color-mix(in srgb, #fff 12%, transparent);
    box-shadow: inset 0 1px 0 color-mix(in srgb, #fff 16%, transparent);
  }
  .band { background: color-mix(in srgb, var(--band) 55%, transparent); }
  .nav { background: color-mix(in srgb, var(--bg) 55%, transparent); }
  .hero-overlay::after { background: linear-gradient(180deg,
    color-mix(in srgb, var(--bg) 30%, transparent) 0%, color-mix(in srgb, var(--bg) 88%, transparent) 100%); }
  .hero-bg { opacity: .5; }
  @media (prefers-reduced-motion: reduce) { body::before { animation: none; } }
  @media (prefers-reduced-transparency: reduce) {
    .cell, .rv, .stat { background: var(--surface); backdrop-filter: none; -webkit-backdrop-filter: none; }
    body::before, body::after { display: none; }
  }`,
};

DEFINED.minimal = {
  label: "Gallery minimal",
  suits:
    "Boutiques, architects, consultants, tailors, opticians, anything premium and quiet. Whitespace does the work, type carries the page.",
  surface: "flat",
  radius: 0,
  buttonRadius: 0,
  display: { family: SANS, weight: 450, tracking: "-0.035em", size: ["2.4rem", "5.4vw", "4rem"], transform: "none" },
  body: { family: SANS, size: "15.5px" },
  hero: "stacked",
  rhythm: { section: "128px", hero: "88px" },
  defaultTheme: "light",
  // Nothing is boxed. One quote, a quiet list, and a lot of air.
  layout: [
    { kind: "proof", variant: "inline" },
    { kind: "services", variant: "rows" },
    { kind: "reviews", variant: "lead" },
    { kind: "faq", variant: "columns" },
    { kind: "visit", variant: "centered" },
  ],
  css: `
  /* Almost nothing has a container. Space and hairlines carry the structure. */
  .cell, .rv { background: transparent; border: 0; border-top: 1px solid var(--line);
    border-radius: 0; padding: 28px 0 0; }
  .cell-wash { background: transparent; border-top: 1px solid var(--line); color: inherit; }
  .cell-wash h3 { color: var(--accent); }
  .cell-wash p { color: var(--muted); opacity: 1; }
  .cell-photo { padding: 0; border-top: 0; }
  .rv-summary { background: transparent; border-top: 1px solid var(--line); color: inherit; padding: 28px 0 0; }
  .rv-score { color: var(--accent); font-weight: 450; }
  .rv-stars, .rv-meta { color: var(--muted); }
  .proof-grid { border: 0; border-top: 1px solid var(--line); border-radius: 0; background: transparent; gap: 0; }
  .stat { background: transparent; padding: 24px 24px 24px 0; }
  .stat-value { font-weight: 450; }
  .band { background: transparent; border-top: 1px solid var(--line); }
  .nav { border-bottom: 0; }
  .btn { border-radius: 0; font-weight: 500; }
  .btn-primary { background: var(--fg); color: var(--bg); }
  .section-title { font-weight: 450; }
  .bento, .reviews { gap: 40px 32px; }
  .hero-stacked .hero-media { aspect-ratio: 21 / 9; }`,
};

export const AESTHETICS = DEFINED as Record<AestheticName, Aesthetic>;
export const AESTHETIC_NAMES = Object.keys(AESTHETICS) as AestheticName[];

/** Trade to aesthetic, used when the model omits or invents a value. */
const BY_TRADE: Array<[RegExp, AestheticName]> = [
  [/dent|ortho|doctor|clinic|hospital|physio|lab|diagnost|optic|pharma/i, "clinical"],
  [/salon|spa|beauty|parlour|parlor|nail|skin|wellness|interior/i, "glass"],
  [/plumb|electric|garage|mechanic|repair|construct|builder|pest|weld|hardware|movers/i, "industrial"],
  [/cafe|coffee|restaurant|bakery|dhaba|caterer|food|tiffin|juice/i, "hospitality"],
  [/gym|fitness|yoga|crossfit|sport|academy|coaching|tutor|dance|martial/i, "kinetic"],
  [/photo|wedding|event|studio|jewel/i, "editorial"],
  [/architect|boutique|tailor|optic|atelier|gallery|consult/i, "minimal"],
  [/tech|software|agency|media|music|creative|brand/i, "aurora"],
];

export function resolveAesthetic(
  requested: string | undefined,
  category: string,
): AestheticName {
  if (AESTHETIC_NAMES.includes(requested as AestheticName)) {
    return requested as AestheticName;
  }
  for (const [pattern, name] of BY_TRADE) {
    if (pattern.test(category)) return name;
  }
  return "clinical";
}

/** Compact menu handed to the model when it picks a family. */
export function aestheticMenu(): string {
  return AESTHETIC_NAMES.map(
    (name) => `- ${name} (${AESTHETICS[name].label}): ${AESTHETICS[name].suits}`,
  ).join("\n");
}
