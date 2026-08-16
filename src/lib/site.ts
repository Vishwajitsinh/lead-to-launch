import {
  AESTHETICS,
  resolveAesthetic,
  type Aesthetic,
  type SectionSpec,
} from "./aesthetics";
import { PALETTES, resolvePalette, type Palette } from "./design";
import { tradePhoto } from "./photos";
import type { DesignBrief, Lead, Review, SiteContent } from "./types";

/**
 * Compose the design brief and copy into one self-contained page.
 *
 * Design read: local service landing page for a phone-first customer, trust
 * language, native CSS with a bento review grid. Dials: VARIANCE 6 /
 * MOTION 4 / DENSITY 3 — a booking page earns trust before it shows off.
 *
 * Everything is inlined (no CDN, no build step) so the file renders offline
 * and can be handed to a prospect as a single attachment.
 */
export function renderSite(
  lead: Lead,
  brief: DesignBrief,
  content: SiteContent,
): string {
  const paletteName = resolvePalette(brief.palette);
  const { light, dark } = PALETTES[paletteName];
  const aesthetic = AESTHETICS[resolveAesthetic(brief.aesthetic, lead.category)];

  const phoneDigits = (lead.phone ?? "").replace(/\D/g, "");
  const waLink = phoneDigits
    ? `https://wa.me/${phoneDigits}?text=${encodeURIComponent(content.whatsappMessage)}`
    : "#visit";
  const telLink = phoneDigits ? `tel:+${phoneDigits}` : "#visit";
  const mapsLink =
    lead.mapsUrl ??
    `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${lead.name} ${lead.address}`)}`;

  const reviews = pickReviews(lead.reviews);
  const locality = localityOf(lead.address);

  return `<!doctype html>
<html lang="en"${aesthetic.defaultTheme ? ` data-theme="${aesthetic.defaultTheme}"` : ""}>
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${esc(lead.name)} | ${esc(lead.category)} in ${esc(locality)}</title>
<meta name="description" content="${esc(content.hero.subheadline)}" />
<meta property="og:title" content="${esc(lead.name)}" />
<meta property="og:description" content="${esc(content.hero.subheadline)}" />
<meta name="theme-color" content="${aesthetic.defaultTheme === "dark" ? dark.bg : light.accent}" />
${schemaBlock(lead, reviews)}
<style>
${styles(light, dark, aesthetic)}
</style>
</head>
<body>
<a class="skip" href="#main">Skip to content</a>

<header class="nav">
  <div class="wrap nav-inner">
    <a class="brand" href="#top">${esc(shortName(lead.name))}</a>
    <nav class="nav-links" aria-label="Sections">
      <a href="#services">Services</a>
      <a href="#reviews">Reviews</a>
      <a href="#visit">Visit</a>
    </nav>
    <a class="btn btn-primary nav-cta" href="${waLink}">${esc(content.hero.primaryCta)}</a>
  </div>
</header>

<main id="main">
  ${heroBlock(lead, content, aesthetic, waLink, telLink)}
${renderSections(aesthetic.layout, {
  lead,
  content,
  reviews,
  waLink,
  mapsLink,
  locality,
})}
</main>

<footer class="foot">
  <div class="wrap foot-inner">
    <span>${esc(lead.name)}</span>
    <span>${esc(lead.address)}</span>
    ${lead.phone ? `<a href="${telLink}">${esc(lead.phone)}</a>` : ""}
  </div>
</footer>

<div class="dock">
  <a class="btn btn-primary" href="${waLink}">${esc(content.hero.primaryCta)}</a>
</div>

<script>
// Reveal on enter. IntersectionObserver rather than a scroll listener so the
// page never does layout work on every frame.
(function () {
  var els = document.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window) ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    els.forEach(function (el) { el.classList.add('in'); });
    return;
  }
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('in');
      io.unobserve(entry.target);
    });
  }, { threshold: 0.18 });
  els.forEach(function (el) { io.observe(el); });
})();
</script>
</body>
</html>`;
}

/* ---------------------------------------------------------------- blocks */

/**
 * Hero composition, chosen by aesthetic family.
 *
 * `split` puts copy and photo side by side, `overlay` sets copy over a
 * full-bleed image, and `stacked` leads with the image above centred copy.
 * All three keep the headline and both CTAs inside the first viewport.
 */
function heroBlock(
  lead: Lead,
  content: SiteContent,
  aesthetic: Aesthetic,
  waLink: string,
  telLink: string,
): string {
  const copy = `<h1>${esc(content.hero.headline)}</h1>
        <p class="lede">${esc(content.hero.subheadline)}</p>
        <div class="cta-row">
          <a class="btn btn-primary" href="${waLink}">${esc(content.hero.primaryCta)}</a>
          <a class="btn btn-line" href="${telLink}">${esc(content.hero.secondaryCta)}</a>
        </div>`;

  if (aesthetic.hero === "overlay") {
    return `<section class="hero hero-overlay" id="top">
    <img class="hero-bg" src="${tradePhoto(lead.category, 0, 1800, 1100)}"
         alt="Inside ${esc(lead.name)}" width="1800" height="1100" loading="eager" fetchpriority="high" />
    <div class="wrap hero-overlay-copy reveal">
      ${copy}
    </div>
  </section>`;
  }

  if (aesthetic.hero === "stacked") {
    return `<section class="hero hero-stacked" id="top">
    <div class="wrap">
      <figure class="hero-media reveal">
        <img src="${tradePhoto(lead.category, 0, 1600, 900)}"
             alt="Inside ${esc(lead.name)}" width="1600" height="900" loading="eager" fetchpriority="high" />
      </figure>
      <div class="hero-copy reveal">
        ${copy}
      </div>
    </div>
  </section>`;
  }

  return `<section class="hero" id="top">
    <div class="wrap hero-grid">
      <div class="hero-copy reveal">
        ${copy}
      </div>
      <figure class="hero-media reveal">
        <img src="${tradePhoto(lead.category, 0, 900, 1100)}"
             alt="Inside ${esc(lead.name)}" width="900" height="1100" loading="eager" fetchpriority="high" />
      </figure>
    </div>
  </section>`;
}

interface BlockContext {
  lead: Lead;
  content: SiteContent;
  reviews: Review[];
  waLink: string;
  mapsLink: string;
  locality: string;
}

/**
 * Build the page body from the family's section spec.
 *
 * Alternating band backgrounds are applied here rather than per block, so a
 * family that reorders its sections still gets a correct light and dark rhythm.
 */
function renderSections(layout: SectionSpec[], ctx: BlockContext): string {
  return layout
    .map((spec, index) => {
      const band = index % 2 === 1 ? " band" : "";
      switch (spec.kind) {
        case "proof":
          return spec.variant === "inline"
            ? proofInline(ctx)
            : proofStrip(ctx);
        case "services":
          return servicesSection(spec.variant, ctx, band);
        case "reviews":
          return reviewsSection(spec.variant, ctx, band);
        case "faq":
          return ctx.content.faq.length
            ? faqSection(spec.variant, ctx, band)
            : "";
        case "visit":
          return visitSection(spec.variant, ctx, band);
      }
    })
    .filter(Boolean)
    .join("\n");
}

/* --------------------------------------------------------------- proof */

function proofStrip({ lead, content }: BlockContext): string {
  return `  <section class="proof" aria-label="At a glance">
    <div class="wrap proof-grid">
      ${lead.rating ? statCell(lead.rating.toFixed(1), `Google rating, ${lead.reviewCount} reviews`, true) : ""}
      ${content.stats.slice(0, 3).map((s) => statCell(s.value, s.label, false)).join("\n      ")}
    </div>
  </section>`;
}

/** One sentence instead of a tile row, for families that avoid containers. */
function proofInline({ lead, content }: BlockContext): string {
  const parts = [
    lead.rating ? `Rated ${lead.rating.toFixed(1)} by ${lead.reviewCount} customers on Google` : null,
    ...content.stats.slice(0, 2).map((s) => `${s.value} ${s.label.toLowerCase()}`),
  ].filter(Boolean);
  return `  <section class="proof-inline">
    <p class="wrap">${esc(parts.join(". "))}.</p>
  </section>`;
}

/* ------------------------------------------------------------ services */

function servicesSection(
  variant: "bento" | "rows" | "index" | "alternating" | "spec",
  ctx: BlockContext,
  band: string,
): string {
  const { content } = ctx;
  const head = `<h2 class="section-title">${esc(content.highlight.title)}</h2>
      <p class="section-lede">${esc(content.highlight.body)}</p>`;

  const body = {
    bento: () => `<div class="bento">${serviceCells(content.services, ctx.lead, ctx.waLink)}</div>`,
    rows: () => servicesRows(ctx),
    index: () => servicesIndex(ctx),
    alternating: () => servicesAlternating(ctx),
    spec: () => servicesSpec(ctx),
  }[variant]();

  return `  <section class="section${band}" id="services">
    <div class="wrap">
      ${head}
      ${body}
    </div>
  </section>`;
}

/** Two columns of plain text separated by hairlines. No containers at all. */
function servicesRows({ content, waLink }: BlockContext): string {
  return `<div class="rows">
        ${content.services
          .map(
            (s, i) => `<div class="row reveal">
          <h3>${esc(s.title)}</h3>
          <p>${esc(s.body)}</p>
          ${i === 0 ? `<a class="cell-cta" href="${waLink}">Ask about this</a>` : ""}
        </div>`,
          )
          .join("\n        ")}
      </div>`;
}

/** Full-width numbered index. The number carries the rhythm, not a box. */
function servicesIndex({ content, lead }: BlockContext): string {
  return `<ol class="index">
        ${content.services
          .map(
            (s, i) => `<li class="index-row reveal">
          <span class="index-num">${String(i + 1).padStart(2, "0")}</span>
          <span class="index-body">
            <span class="index-title">${esc(s.title)}</span>
            <span class="index-text">${esc(s.body)}</span>
          </span>
        </li>`,
          )
          .join("\n        ")}
      </ol>
      <figure class="index-media reveal">
        <img src="${tradePhoto(lead.category, 1, 1600, 700)}"
             alt="${esc(lead.category)} at ${esc(lead.name)}" width="1600" height="700" loading="lazy" />
      </figure>`;
}

/**
 * Alternating text and photography. Capped at two flips before a plain row,
 * because a third repeat of the same split reads as a template.
 */
function servicesAlternating({ content, lead, waLink }: BlockContext): string {
  const split = content.services.slice(0, 2);
  const rest = content.services.slice(2);

  const splits = split
    .map(
      (s, i) => `<div class="alt${i % 2 === 1 ? " alt-flip" : ""} reveal">
          <div class="alt-copy">
            <h3>${esc(s.title)}</h3>
            <p>${esc(s.body)}</p>
            ${i === 0 ? `<a class="cell-cta" href="${waLink}">Ask about this</a>` : ""}
          </div>
          <figure class="alt-media">
            <img src="${tradePhoto(lead.category, i + 1, 900, 700)}"
                 alt="${esc(s.title)} at ${esc(lead.name)}" width="900" height="700" loading="lazy" />
          </figure>
        </div>`,
    )
    .join("\n        ");

  const tail = rest.length
    ? `<div class="alt-rest">
          ${rest
            .map(
              (s) => `<div class="row reveal">
            <h3>${esc(s.title)}</h3>
            <p>${esc(s.body)}</p>
          </div>`,
            )
            .join("\n          ")}
        </div>`
    : "";

  return `<div class="alts">${splits}${tail}</div>`;
}

/** Utility list: label on the left, plain description on the right. */
function servicesSpec({ content, waLink }: BlockContext): string {
  return `<dl class="spec">
        ${content.services
          .map(
            (s) => `<div class="spec-row reveal">
          <dt>${esc(s.title)}</dt>
          <dd>${esc(s.body)}</dd>
        </div>`,
          )
          .join("\n        ")}
      </dl>
      <a class="btn btn-primary spec-cta" href="${waLink}">Get a quote</a>`;
}

/* ------------------------------------------------------------- reviews */

function reviewsSection(
  variant: "bento" | "columns" | "rail" | "lead" | "ticker",
  ctx: BlockContext,
  band: string,
): string {
  const { content, mapsLink, reviews } = ctx;
  if (!reviews.length) return "";

  const body = {
    bento: () => `<div class="reviews">${reviewGrid(ctx.lead, reviews)}</div>`,
    columns: () => reviewsColumns(ctx),
    rail: () => reviewsRail(ctx),
    lead: () => reviewsLead(ctx),
    ticker: () => reviewsTicker(ctx),
  }[variant]();

  // The ticker runs full bleed, so it sits outside the content wrapper.
  if (variant === "ticker") {
    return `  <section class="section${band}" id="reviews">
    <div class="wrap"><h2 class="section-title">${esc(content.reviewsHeading)}</h2></div>
    ${body}
    <div class="wrap"><a class="link-out" href="${mapsLink}" target="_blank" rel="noreferrer">Read every review on Google</a></div>
  </section>`;
  }

  return `  <section class="section${band}" id="reviews">
    <div class="wrap">
      <h2 class="section-title">${esc(content.reviewsHeading)}</h2>
      ${body}
      <a class="link-out" href="${mapsLink}" target="_blank" rel="noreferrer">Read every review on Google</a>
    </div>
  </section>`;
}

/** Quiet two-column quotes, hairline separated. */
function reviewsColumns({ reviews, lead }: BlockContext): string {
  return `<div class="rv-cols">
        ${reviews
          .slice(0, 4)
          .map(
            (r) => `<blockquote class="rv-col reveal">
          <p>&ldquo;${esc(clampWords(r.text, 32))}&rdquo;</p>
          <cite>${esc(r.author)}<span>${esc(r.relativeTime)}</span></cite>
        </blockquote>`,
          )
          .join("\n        ")}
      </div>
      <p class="rv-aggregate">${lead.rating ? `${lead.rating.toFixed(1)} average across ${lead.reviewCount} Google reviews` : `${lead.reviewCount} Google reviews`}</p>`;
}

/** Horizontal scroll rail. Reads as a feed rather than a grid. */
function reviewsRail({ reviews, lead }: BlockContext): string {
  return `<div class="rail" role="list">
        <article class="rail-card rail-score" role="listitem">
          <span class="rv-score">${esc(lead.rating ? lead.rating.toFixed(1) : "New")}</span>
          <span class="rv-meta">${lead.reviewCount} Google reviews</span>
        </article>
        ${reviews
          .map(
            (r) => `<article class="rail-card" role="listitem">
          <p class="rv-body">&ldquo;${esc(clampWords(r.text, 30))}&rdquo;</p>
          <footer class="rv-by"><span class="rv-name">${esc(r.author)}</span><span class="rv-when">${esc(r.relativeTime)}</span></footer>
        </article>`,
          )
          .join("\n        ")}
      </div>`;
}

/** One quote at display size, with the rest reduced to a supporting line. */
function reviewsLead({ reviews, lead }: BlockContext): string {
  const [first, ...rest] = reviews;
  return `<blockquote class="rv-lead reveal">
        <p>&ldquo;${esc(clampWords(first.text, 18))}&rdquo;</p>
        <cite>${esc(first.author)}<span>${esc(first.relativeTime)}</span></cite>
      </blockquote>
      ${
        rest.length
          ? `<div class="rv-supporting">
        ${rest
          .slice(0, 2)
          .map(
            (r) => `<p class="reveal">&ldquo;${esc(clampWords(r.text, 16))}&rdquo; <span>${esc(r.author)}</span></p>`,
          )
          .join("\n        ")}
      </div>`
          : ""
      }
      <p class="rv-aggregate">${lead.rating ? `${lead.rating.toFixed(1)} across ${lead.reviewCount} Google reviews` : `${lead.reviewCount} Google reviews`}</p>`;
}

/**
 * Full-bleed marquee of short quotes. The page's only marquee, and it pauses
 * under reduced motion rather than animating regardless.
 */
function reviewsTicker({ reviews }: BlockContext): string {
  const items = reviews
    .map(
      (r) => `<span class="tick"><b>${esc(r.author)}</b> ${esc(clampWords(r.text, 14))}</span>`,
    )
    .join("");
  // Duplicated once so the loop has no visible seam.
  return `<div class="ticker" aria-label="Customer reviews">
      <div class="ticker-track">${items}${items}</div>
    </div>`;
}

/* ----------------------------------------------------------- faq, visit */

function faqSection(
  variant: "accordion" | "columns",
  { content }: BlockContext,
  band: string,
): string {
  const items = content.faq.slice(0, 5);
  const body =
    variant === "columns"
      ? `<div class="qa-cols">
        ${items
          .map(
            (item) => `<div class="qa-col reveal">
          <h3>${esc(item.question)}</h3>
          <p>${esc(item.answer)}</p>
        </div>`,
          )
          .join("\n        ")}
      </div>`
      : `<div class="faq">
        ${items
          .map(
            (item) => `<details class="qa">
          <summary>${esc(item.question)}</summary>
          <p>${esc(item.answer)}</p>
        </details>`,
          )
          .join("\n        ")}
      </div>`;

  return `  <section class="section${band}" id="faq">
    <div class="wrap">
      <h2 class="section-title">Before you book</h2>
      ${body}
    </div>
  </section>`;
}

function visitSection(
  variant: "split" | "centered",
  { lead, content, waLink, mapsLink, locality }: BlockContext,
  band: string,
): string {
  const actions = `<div class="cta-row">
          <a class="btn btn-primary" href="${waLink}">${esc(content.hero.primaryCta)}</a>
          <a class="btn btn-line" href="${mapsLink}" target="_blank" rel="noreferrer">Directions</a>
        </div>`;

  if (variant === "centered") {
    return `  <section class="section${band} visit-centered" id="visit">
    <div class="wrap">
      <h2 class="section-title">${esc(content.visit.heading)}</h2>
      <p class="section-lede">${esc(content.visit.body)}</p>
      <address class="address">${esc(lead.address)}</address>
      ${actions}
    </div>
  </section>`;
  }

  return `  <section class="section${band}" id="visit">
    <div class="wrap visit-grid">
      <div>
        <h2 class="section-title">${esc(content.visit.heading)}</h2>
        <p class="section-lede">${esc(content.visit.body)}</p>
        <address class="address">${esc(lead.address)}</address>
        ${actions}
      </div>
      <figure class="visit-media">
        <img src="${tradePhoto(lead.category, 2, 800, 600)}"
             alt="${esc(lead.name)} in ${esc(locality)}" width="800" height="600" loading="lazy" />
      </figure>
    </div>
  </section>`;
}

function statCell(value: string, label: string, isRating: boolean): string {
  return `<div class="stat${isRating ? " stat-lead" : ""}">
        <span class="stat-value">${esc(value)}${isRating ? '<span class="star">&#9733;</span>' : ""}</span>
        <span class="stat-label">${esc(label)}</span>
      </div>`;
}

/**
 * Service tiles plus one photo tile, sized so the grid ends on a complete row.
 * A photo cell mid-grid keeps the section from reading as a wall of text, and
 * one tinted cell carries the accent colour into the layout.
 */
function serviceCells(
  services: SiteContent["services"],
  lead: Lead,
  waLink: string,
): string {
  const items = services.slice(0, 5);
  const n = items.length;
  // span = n text cells + optional extra column on the first + photo cell width
  const firstWide = (n + 1 + 1) % 3 === 0;
  const photoSpan = (n + (firstWide ? 1 : 0) + 1) % 3 === 0 ? 1 : 2;

  const photo = `<figure class="cell cell-photo${photoSpan === 2 ? " cell-wide" : ""} reveal">
          <img src="${tradePhoto(lead.category, 1, 900, 700)}"
               alt="${esc(lead.category)} work at ${esc(lead.name)}" width="900" height="700" loading="lazy" />
        </figure>`;

  const cells = items.map((service, i) => {
    const wide = i === 0 && firstWide ? " cell-wide" : "";
    // Tint the last text cell so the accent appears once, late in the grid.
    const tinted = i === n - 1 && n > 2 ? " cell-wash" : "";
    return `<article class="cell${wide}${tinted} reveal">
          <h3>${esc(service.title)}</h3>
          <p>${esc(service.body)}</p>
          ${i === 0 ? `<a class="cell-cta" href="${waLink}">Ask about this</a>` : ""}
        </article>`;
  });

  // Photo lands second so the flagship service still opens the grid.
  cells.splice(Math.min(2, cells.length), 0, photo);
  return cells.join("\n        ");
}

/**
 * The rating tile plus one cell per review, with spans chosen so the grid
 * always ends on a complete row. A three-column grid with a lone orphan cell
 * reads as a layout bug, so the widths adapt to however many reviews the
 * listing actually has.
 */
function reviewGrid(lead: Lead, reviews: Review[]): string {
  const { summaryWide, firstWide, count } = balance(reviews.length);
  const shown = reviews.slice(0, count);

  const summary = `<article class="rv rv-summary${summaryWide ? " rv-wide" : ""} reveal">
          <span class="rv-score">${esc(lead.rating ? lead.rating.toFixed(1) : "New")}</span>
          <span class="rv-stars" aria-hidden="true">${"&#9733;".repeat(Math.round(lead.rating ?? 5))}</span>
          <span class="rv-meta">${lead.reviewCount} Google reviews</span>
        </article>`;

  const cells = shown.map(
    (review, i) => `<article class="rv${i === 0 && firstWide ? " rv-wide" : ""} reveal">
          <p class="rv-body">&ldquo;${esc(clampWords(review.text, 34))}&rdquo;</p>
          <footer class="rv-by">
            <span class="rv-name">${esc(review.author)}</span>
            <span class="rv-when">${esc(review.relativeTime)}</span>
          </footer>
        </article>`,
  );

  return [summary, ...cells].join("\n        ");
}

/**
 * Pick cell widths for a three-column grid so the total span is a multiple of
 * three. Drops the least useful review rather than leaving a hole.
 */
function balance(available: number): {
  summaryWide: boolean;
  firstWide: boolean;
  count: number;
} {
  for (let count = Math.min(available, 5); count >= 0; count--) {
    for (const summaryWide of [false, true]) {
      for (const firstWide of [false, true]) {
        if (count === 0 && firstWide) continue;
        const span = (summaryWide ? 2 : 1) + count + (firstWide ? 1 : 0);
        if (span % 3 === 0) return { summaryWide, firstWide, count };
      }
    }
  }
  return { summaryWide: false, firstWide: false, count: available };
}

/** JSON-LD so the page can win rich results the Maps listing cannot. */
function schemaBlock(lead: Lead, reviews: Review[]): string {
  const data = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name: lead.name,
    address: lead.address,
    telephone: lead.phone ?? undefined,
    aggregateRating: lead.rating
      ? {
          "@type": "AggregateRating",
          ratingValue: lead.rating,
          reviewCount: lead.reviewCount,
        }
      : undefined,
    review: reviews.slice(0, 3).map((r) => ({
      "@type": "Review",
      author: { "@type": "Person", name: r.author },
      reviewRating: { "@type": "Rating", ratingValue: r.rating },
      reviewBody: r.text,
    })),
  };
  return `<script type="application/ld+json">${JSON.stringify(data)}</script>`;
}

/* ----------------------------------------------------------------- style */

const MONO_STACK = `ui-monospace, "Cascadia Mono", "SF Mono", Menlo, Consolas, monospace`;

function styles(light: Palette, dark: Palette, a: Aesthetic): string {
  return `
  :root {
    ${vars(light)}
    --radius: ${a.radius}px;
    --pill: ${a.buttonRadius}px;
    --shell: 1180px;
    --display: ${a.display.family};
    --body: ${a.body.family};
    --section-gap: ${a.rhythm.section};
    --hero-gap: ${a.rhythm.hero};
  }
  :root[data-theme="dark"] { ${vars(dark)} }
  @media (prefers-color-scheme: dark) {
    :root:not([data-theme="light"]) { ${vars(dark)} }
  }

  * { box-sizing: border-box; }
  html { scroll-behavior: smooth; }
  body {
    margin: 0; background: var(--bg); color: var(--fg);
    font: ${a.body.size}/1.6 var(--body);
    -webkit-font-smoothing: antialiased;
  }
  img { max-width: 100%; height: auto; display: block; }
  .wrap { width: 100%; max-width: var(--shell); margin: 0 auto; padding: 0 24px; }
  .skip { position: absolute; left: -9999px; }
  .skip:focus { left: 16px; top: 16px; background: var(--surface); padding: 10px 16px; border-radius: var(--radius); z-index: 50; }

  /* Nav: one line, 68px tall. */
  .nav { position: sticky; top: 0; z-index: 20; background: color-mix(in srgb, var(--bg) 88%, transparent);
    backdrop-filter: blur(12px); border-bottom: 1px solid var(--line); }
  .nav-inner { display: flex; align-items: center; gap: 24px; height: 68px; }
  .brand { font-weight: 650; letter-spacing: -0.02em; text-decoration: none; color: var(--fg); font-size: 1.05rem; }
  .nav-links { margin-left: auto; display: flex; gap: 24px; }
  .nav-links a { color: var(--muted); text-decoration: none; font-size: 0.92rem; }
  .nav-links a:hover { color: var(--fg); }

  .btn { display: inline-flex; align-items: center; justify-content: center; white-space: nowrap;
    border-radius: var(--pill); padding: 13px 24px; font-weight: 600; font-size: 0.95rem;
    text-decoration: none; transition: transform .15s cubic-bezier(.16,1,.3,1), opacity .15s; }
  .btn:active { transform: translateY(1px) scale(.99); }
  .btn-primary { background: var(--accent); color: var(--accent-fg); }
  .btn-primary:hover { opacity: .92; }
  .btn-line { border: 1px solid var(--line); color: var(--fg); }
  .btn-line:hover { background: var(--band); }

  /* Hero: composition set by the aesthetic family, always inside one viewport. */
  .hero { padding: var(--hero-gap) 0 56px; }
  .hero-grid { display: grid; grid-template-columns: 1.15fr .85fr; gap: 56px; align-items: center; }
  .hero h1 { margin: 0 0 18px; font-family: var(--display);
    font-size: clamp(${a.display.size[0]}, ${a.display.size[1]}, ${a.display.size[2]});
    line-height: 1.08; letter-spacing: ${a.display.tracking}; font-weight: ${a.display.weight};
    text-transform: ${a.display.transform}; }
  .lede { margin: 0 0 28px; font-size: 1.12rem; color: var(--muted); max-width: 34ch; }
  .cta-row { display: flex; flex-wrap: wrap; gap: 12px; }
  .hero-media { margin: 0; border-radius: var(--radius); overflow: hidden; background: var(--band);
    aspect-ratio: 9 / 11; }
  .hero-media img { width: 100%; height: 100%; object-fit: cover; }

  /* Overlay hero: copy sits on the image behind a scrim, so text stays AA. */
  .hero-overlay { position: relative; min-height: min(78dvh, 680px); display: flex; align-items: flex-end;
    padding: 0 0 56px; overflow: hidden; }
  .hero-bg { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; z-index: -2; }
  .hero-overlay::after { content: ""; position: absolute; inset: 0; z-index: -1;
    background: linear-gradient(180deg, color-mix(in srgb, #000 18%, transparent) 0%,
      color-mix(in srgb, #000 72%, transparent) 100%); }
  .hero-overlay-copy { padding-top: 96px; }
  .hero-overlay h1, .hero-overlay .lede { color: #fff; }
  .hero-overlay .lede { opacity: .9; max-width: 42ch; }
  .hero-overlay .btn-line { border-color: color-mix(in srgb, #fff 45%, transparent); color: #fff; }
  .hero-overlay .btn-line:hover { background: color-mix(in srgb, #fff 14%, transparent); }

  /* Stacked hero: the work leads, the copy follows. */
  .hero-stacked .hero-media { aspect-ratio: 16 / 9; margin-bottom: 36px; }
  .hero-stacked .hero-copy { max-width: 44rem; }
  .hero-stacked .lede { max-width: 52ch; }

  /* Proof strip sits under the hero, never inside it. */
  .proof { padding: 8px 0 40px; }
  .proof-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 1px; background: var(--line);
    border: 1px solid var(--line); border-radius: var(--radius); overflow: hidden; }
  .stat { background: var(--bg); padding: 22px 20px; display: flex; flex-direction: column; gap: 4px; }
  .stat-lead { background: var(--band); }
  .stat-value { font-size: 1.7rem; font-weight: 660; letter-spacing: -0.02em; font-variant-numeric: tabular-nums; }
  .star { color: var(--accent); font-size: 1.1rem; margin-left: 4px; }
  .stat-label { font-size: .84rem; color: var(--muted); }

  .section { padding: var(--section-gap) 0; }
  .band { background: var(--band); }
  .section-title { margin: 0 0 12px; font-family: var(--display); font-size: clamp(1.5rem, 2.6vw, 2.1rem);
    letter-spacing: -0.028em; font-weight: ${Math.min(a.display.weight, 700)}; }
  .section-lede { margin: 0 0 36px; color: var(--muted); max-width: 58ch; }

  /* Bento: mixed cell sizes, one photo cell, one tinted cell. */
  .bento { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; }
  .cell { background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius);
    padding: 26px; margin: 0; }
  .cell h3 { margin: 0 0 8px; font-size: 1.12rem; letter-spacing: -0.015em; font-weight: 620; }
  .cell p { margin: 0; color: var(--muted); font-size: .96rem; }
  .cell-wide { grid-column: span 2; }
  .cell-wash { background: var(--wash); border-color: transparent; color: #fff; }
  .cell-wash h3, .cell-wash p { color: #fff; }
  .cell-wash p { opacity: .84; }
  .cell-photo { padding: 0; overflow: hidden; }
  .cell-photo img { width: 100%; height: 100%; object-fit: cover; min-height: 220px; }
  .cell-cta { display: inline-block; margin-top: 16px; color: var(--accent); font-weight: 600;
    font-size: .93rem; text-decoration: none; }
  .cell-cta:hover { text-decoration: underline; }

  /* Review bento: summary tile plus mixed-width quote tiles. */
  .reviews { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; }
  .rv { background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius);
    padding: 24px; margin: 0; display: flex; flex-direction: column; gap: 14px; }
  .rv-wide { grid-column: span 2; }
  .rv-summary { background: var(--wash); border-color: transparent; color: #fff; gap: 6px; justify-content: center; }
  .rv-score { font-size: 3rem; font-weight: 680; line-height: 1; letter-spacing: -0.04em; }
  .rv-stars { letter-spacing: 2px; opacity: .92; }
  .rv-meta { font-size: .86rem; opacity: .78; }
  .rv-body { margin: 0; font-size: 1rem; line-height: 1.55; }
  .rv-by { display: flex; gap: 10px; align-items: baseline; margin-top: auto; }
  .rv-name { font-weight: 600; font-size: .92rem; }
  .rv-when { color: var(--muted); font-size: .82rem; }
  .link-out { display: inline-block; margin-top: 26px; color: var(--muted); font-size: .92rem; }

  /* Inline proof: a sentence where other families put a tile row. */
  .proof-inline { padding: 8px 0 0; }
  .proof-inline p { margin: 0; color: var(--muted); font-size: 1rem; max-width: 62ch; }

  /* Plain rows. Two columns of text, hairlines, no containers. */
  .rows { display: grid; grid-template-columns: repeat(2, 1fr); gap: 0 48px; }
  .row { border-top: 1px solid var(--line); padding: 24px 0; }
  .row h3 { margin: 0 0 6px; font-size: 1.05rem; font-weight: 620; letter-spacing: -0.015em; }
  .row p { margin: 0; color: var(--muted); font-size: .96rem; max-width: 46ch; }

  /* Numbered index. The number sets the rhythm instead of a card. */
  .index { list-style: none; margin: 0; padding: 0; border-top: 1px solid var(--line); }
  .index-row { display: grid; grid-template-columns: 64px 1fr; gap: 20px; align-items: baseline;
    border-bottom: 1px solid var(--line); padding: 26px 0; }
  .index-num { font-family: ${MONO_STACK}; font-size: .82rem; color: var(--accent); }
  .index-body { display: grid; grid-template-columns: minmax(0, 22ch) 1fr; gap: 8px 32px; align-items: baseline; }
  .index-title { font-family: var(--display); font-size: 1.35rem; letter-spacing: -0.02em; }
  .index-text { color: var(--muted); font-size: .98rem; max-width: 52ch; }
  .index-media { margin: 40px 0 0; border-radius: var(--radius); overflow: hidden; aspect-ratio: 21 / 9; }
  .index-media img { width: 100%; height: 100%; object-fit: cover; }

  /* Alternating splits, capped at two before the layout changes shape. */
  .alts { display: flex; flex-direction: column; gap: 56px; }
  .alt { display: grid; grid-template-columns: 1fr 1fr; gap: 48px; align-items: center; }
  .alt-flip .alt-copy { order: 2; }
  .alt h3 { margin: 0 0 10px; font-family: var(--display); font-size: 1.5rem; letter-spacing: -0.02em; }
  .alt p { margin: 0; color: var(--muted); max-width: 46ch; }
  .alt-media { margin: 0; border-radius: var(--radius); overflow: hidden; aspect-ratio: 4 / 3; }
  .alt-media img { width: 100%; height: 100%; object-fit: cover; }
  .alt-rest { display: grid; grid-template-columns: repeat(2, 1fr); gap: 0 48px; }

  /* Spec list: label left, description right. */
  .spec { margin: 0; border-top: 2px solid var(--line); }
  .spec-row { display: grid; grid-template-columns: minmax(0, 16rem) 1fr; gap: 24px;
    border-bottom: 1px solid var(--line); padding: 18px 0; }
  .spec dt { font-weight: 700; letter-spacing: -0.01em; }
  .spec dd { margin: 0; color: var(--muted); }
  .spec-cta { margin-top: 28px; }

  /* Review variants. */
  .rv-cols { display: grid; grid-template-columns: repeat(2, 1fr); gap: 0 56px; }
  .rv-col { margin: 0; border-top: 1px solid var(--line); padding: 24px 0; }
  .rv-col p { margin: 0 0 12px; font-size: 1.02rem; line-height: 1.55; }
  .rv-col cite { font-style: normal; font-size: .88rem; font-weight: 600; display: flex; gap: 10px; }
  .rv-col cite span { font-weight: 400; color: var(--muted); }
  .rv-aggregate { margin: 28px 0 0; color: var(--muted); font-size: .92rem; }

  .rail { display: flex; gap: 16px; overflow-x: auto; scroll-snap-type: x mandatory;
    padding-bottom: 12px; margin: 0 -24px; padding-left: 24px; padding-right: 24px; }
  .rail-card { flex: 0 0 min(84vw, 22rem); scroll-snap-align: start; background: var(--surface);
    border: 1px solid var(--line); border-radius: var(--radius); padding: 24px;
    display: flex; flex-direction: column; gap: 14px; }
  .rail-score { flex-basis: min(60vw, 14rem); background: var(--wash); border-color: transparent;
    color: #fff; justify-content: center; gap: 6px; }

  /* A pull quote is a glance, so it stays three or four lines wide-set rather
     than a narrow tower of single words. */
  .rv-lead { margin: 0; max-width: 46rem; }
  .rv-lead p { margin: 0 0 20px; font-family: var(--display);
    font-size: clamp(1.4rem, 2.9vw, 2.1rem); line-height: 1.25; letter-spacing: -0.022em;
    text-wrap: balance; }
  .rv-lead cite { font-style: normal; font-size: .9rem; font-weight: 600; display: flex; gap: 10px; }
  .rv-lead cite span { font-weight: 400; color: var(--muted); }
  .rv-supporting { display: grid; grid-template-columns: repeat(2, 1fr); gap: 32px; margin-top: 48px; }
  .rv-supporting p { margin: 0; color: var(--muted); font-size: .95rem; }
  .rv-supporting span { color: var(--fg); font-weight: 600; }

  .ticker { overflow: hidden; margin: 24px 0 4px; border-block: 1px solid var(--line); padding: 16px 0;
    -webkit-mask-image: linear-gradient(90deg, transparent, #000 6%, #000 94%, transparent);
            mask-image: linear-gradient(90deg, transparent, #000 6%, #000 94%, transparent); }
  .ticker-track { display: flex; gap: 48px; width: max-content; animation: slide 46s linear infinite; }
  .tick { white-space: nowrap; color: var(--muted); font-size: .95rem; }
  .tick b { color: var(--fg); font-weight: 620; margin-right: 8px; }
  @keyframes slide { from { transform: translate3d(0,0,0); } to { transform: translate3d(-50%,0,0); } }
  @media (prefers-reduced-motion: reduce) {
    .ticker-track { animation: none; flex-wrap: wrap; width: auto; gap: 16px 32px; white-space: normal; }
    .ticker { -webkit-mask-image: none; mask-image: none; }
  }

  .qa-cols { display: grid; grid-template-columns: repeat(2, 1fr); gap: 32px 56px; }
  .qa-col h3 { margin: 0 0 8px; font-size: 1.02rem; font-weight: 620; }
  .qa-col p { margin: 0; color: var(--muted); font-size: .96rem; max-width: 46ch; }

  .visit-centered .section-lede { max-width: 52ch; }

  .faq { display: grid; gap: 0; border-top: 1px solid var(--line); }
  .qa { border-bottom: 1px solid var(--line); padding: 18px 0; }
  .qa summary { cursor: pointer; font-weight: 600; list-style: none; }
  .qa summary::-webkit-details-marker { display: none; }
  .qa summary::after { content: "+"; float: right; color: var(--muted); }
  .qa[open] summary::after { content: "\\2013"; }
  .qa p { margin: 12px 0 0; color: var(--muted); max-width: 62ch; }

  .visit-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 48px; align-items: center; }
  .address { font-style: normal; color: var(--muted); margin: 0 0 24px; }
  .visit-media { margin: 0; border-radius: var(--radius); overflow: hidden; aspect-ratio: 4 / 3; background: var(--surface); }
  .visit-media img { width: 100%; height: 100%; object-fit: cover; }

  .foot { border-top: 1px solid var(--line); padding: 28px 0 40px; }
  .foot-inner { display: flex; flex-wrap: wrap; gap: 8px 24px; color: var(--muted); font-size: .88rem; }
  .foot-inner a { color: var(--muted); }

  .dock { display: none; }

  .reveal { opacity: 0; transform: translateY(14px); transition: opacity .5s cubic-bezier(.16,1,.3,1), transform .5s cubic-bezier(.16,1,.3,1); }
  .reveal.in { opacity: 1; transform: none; }
  @media (prefers-reduced-motion: reduce) {
    html { scroll-behavior: auto; }
    .reveal { opacity: 1; transform: none; transition: none; }
    .btn { transition: none; }
  }

  @media (max-width: 900px) {
    .hero-grid { grid-template-columns: 1fr; gap: 32px; }
    .hero-media { aspect-ratio: 4 / 3; order: -1; }
    .lede { max-width: none; }
    .proof-grid { grid-template-columns: repeat(2, 1fr); }
    .bento, .reviews { grid-template-columns: repeat(2, 1fr); }
    .visit-grid { grid-template-columns: 1fr; gap: 28px; }
  }
  @media (max-width: 640px) {
    .wrap { padding: 0 18px; }
    .hero { padding: 40px 0 32px; }
    .section { padding: 52px 0; }
    .nav-links, .nav-cta { display: none; }
    .bento, .reviews { grid-template-columns: 1fr; }
    .cell-wide, .rv-wide { grid-column: span 1; }
    .dock { display: block; position: fixed; left: 16px; right: 16px; bottom: 16px; z-index: 30; }
    .dock .btn { width: 100%; box-shadow: 0 10px 30px color-mix(in srgb, var(--accent) 32%, transparent); }
    body { padding-bottom: 84px; }
    .hero-overlay { min-height: min(72dvh, 560px); }
    .hero-overlay-copy { padding-top: 64px; }
    .hero-stacked .hero-media { aspect-ratio: 4 / 3; }
  }

  @media (max-width: 900px) {
    .rows, .alt-rest, .rv-cols, .rv-supporting, .qa-cols { grid-template-columns: 1fr; }
    .alt, .alt-flip { grid-template-columns: 1fr; gap: 24px; }
    .alt-flip .alt-copy { order: 0; }
    .index-body { grid-template-columns: 1fr; gap: 6px; }
    .spec-row { grid-template-columns: 1fr; gap: 6px; }
  }
  @media (max-width: 640px) {
    .index-row { grid-template-columns: 40px 1fr; gap: 12px; }
    .rail { margin: 0 -18px; padding-left: 18px; padding-right: 18px; }
  }

  /* Aesthetic family: ${a.label} */
  ${a.css}`;
}

function vars(p: Palette): string {
  return `--bg:${p.bg};--band:${p.band};--surface:${p.surface};--line:${p.line};--fg:${p.fg};--muted:${p.muted};--accent:${p.accent};--accent-fg:${p.accentFg};--wash:${p.wash};`;
}

/* ---------------------------------------------------------------- helpers */

/** Highest-rated, most substantial reviews first. */
function pickReviews(reviews: Review[]): Review[] {
  return [...reviews]
    .filter((r) => r.text.trim().length > 40)
    .sort((a, b) => b.rating - a.rating || b.text.length - a.text.length)
    .slice(0, 5);
}

/** Quotes are a glance, not a full read. */
function clampWords(text: string, max: number): string {
  const words = text.replace(/\s+/g, " ").trim().split(" ");
  if (words.length <= max) return words.join(" ");
  return `${words.slice(0, max).join(" ")}...`;
}

function localityOf(address: string): string {
  const parts = address.split(",").map((p) => p.trim()).filter(Boolean);
  return parts.length >= 3 ? parts[parts.length - 3] : (parts[0] ?? "your area");
}

function shortName(name: string): string {
  const clean = name.split(/[:|-]/)[0].trim();
  return clean.length > 28 ? `${clean.slice(0, 27)}...` : clean;
}

export function esc(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/* ------------------------------------------------------------- previews */

const previews = new Map<string, { html: string; createdAt: number }>();

export function savePreview(id: string, html: string): void {
  previews.set(id, { html, createdAt: Date.now() });
  if (previews.size > 50) {
    const oldest = [...previews.entries()].sort(
      (a, b) => a[1].createdAt - b[1].createdAt,
    )[0];
    if (oldest) previews.delete(oldest[0]);
  }
}

export function getPreview(id: string): string | null {
  return previews.get(id)?.html ?? null;
}
