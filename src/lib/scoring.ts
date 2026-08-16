import type { Audit, Gap, Lead, RankedLead, WebPresence } from "./types";

/**
 * Average ticket size (INR) by niche keyword. Used to turn missed search
 * volume into a rupee figure. Falls back to DEFAULT_TICKET.
 */
const TICKET_BY_KEYWORD: Array<[RegExp, number]> = [
  [/dent|ortho|clinic|doctor|hospital|physio/i, 2500],
  [/lawyer|advocate|charter|account|consult/i, 5000],
  [/gym|fitness|yoga|pilates/i, 2000],
  [/salon|spa|parlour|parlor|beauty/i, 1200],
  [/plumb|electric|carpenter|ac repair|pest/i, 900],
  [/cafe|coffee|restaurant|bakery|food/i, 600],
  [/tutor|coaching|academy|school/i, 3000],
  [/photograph|event|wedding|caterer/i, 15000],
  [/real estate|property|interior/i, 25000],
];

const DEFAULT_TICKET = 1200;

/** Share of people who search, find no site, and go to a competitor. */
const LEAK_RATE: Record<WebPresence, number> = {
  none: 0.55,
  social_only: 0.4,
  weak: 0.25,
  strong: 0.05,
};

/** Share of retained searchers who actually convert to a paying job. */
const CONVERSION_RATE = 0.18;

export function ticketSizeFor(niche: string): number {
  for (const [pattern, value] of TICKET_BY_KEYWORD) {
    if (pattern.test(niche)) return value;
  }
  return DEFAULT_TICKET;
}

/**
 * Estimate how many local searches a business is exposed to each month.
 *
 * Reviews are the only public proxy for real-world volume we get from Places,
 * so we treat review count as a sample of served customers: a typical local
 * business collects a review from roughly 1 in 12 customers, and local search
 * intent runs a few multiples above the served base.
 */
export function estimateMonthlySearches(
  reviewCount: number,
  rating: number | null,
): number {
  const customersPerReview = 12;
  const monthsOfHistory = 24;
  const servedPerMonth = (reviewCount * customersPerReview) / monthsOfHistory;
  // Better-rated businesses surface higher in the local pack, so they sit in
  // front of more search intent than their served base alone implies.
  const ratingBoost = rating ? 0.8 + (rating / 5) * 0.6 : 1;
  return Math.round(Math.max(servedPerMonth, 5) * 3 * ratingBoost);
}

export function estimateRevenueLost(
  lead: Lead,
  presence: WebPresence,
  niche: string,
): { revenueLostPerMonth: number; missedSearches: number } {
  const searches = estimateMonthlySearches(lead.reviewCount, lead.rating);
  const missedSearches = Math.round(searches * LEAK_RATE[presence]);
  const ticket = ticketSizeFor(niche || lead.category);
  const revenueLostPerMonth = Math.round(
    missedSearches * CONVERSION_RATE * ticket,
  );
  return { revenueLostPerMonth, missedSearches };
}

export function classifyPresence(website: string | null): WebPresence {
  if (!website) return "none";
  const host = website.toLowerCase();
  if (
    /facebook\.com|instagram\.com|linktr\.ee|wa\.me|justdial\.com|zomato\.com|swiggy\.com/.test(
      host,
    )
  ) {
    return "social_only";
  }
  if (/\.(business\.site|wixsite\.com|blogspot\.com|weebly\.com)/.test(host)) {
    return "weak";
  }
  return "strong";
}

export function buildGaps(input: {
  presence: WebPresence;
  lead: Lead;
  loadMs: number | null;
  https: boolean;
  mobileOptimized: boolean | null;
  hasBooking: boolean;
}): Gap[] {
  const gaps: Gap[] = [];
  const { presence, lead, loadMs, https, mobileOptimized, hasBooking } = input;

  if (presence === "none") {
    gaps.push({
      code: "no_website",
      label: "No website at all — invisible outside Google Maps",
      severity: "critical",
    });
  } else if (presence === "social_only") {
    gaps.push({
      code: "unclaimed_social",
      label: "Only a social/aggregator page, no owned website",
      severity: "critical",
    });
  }

  if (presence !== "none" && !https) {
    gaps.push({
      code: "no_https",
      label: "No HTTPS — browsers flag the site as not secure",
      severity: "high",
    });
  }
  if (loadMs !== null && loadMs > 2500) {
    gaps.push({
      code: "slow_load",
      label: `Slow load (${(loadMs / 1000).toFixed(1)}s to first byte)`,
      severity: "high",
    });
  }
  if (mobileOptimized === false) {
    gaps.push({
      code: "no_mobile",
      label: "No mobile viewport — breaks on phones",
      severity: "high",
    });
  }
  if (!hasBooking) {
    gaps.push({
      code: "no_booking",
      label: "No booking or WhatsApp enquiry layer",
      severity: "high",
    });
  }
  if (!lead.phone) {
    gaps.push({
      code: "no_phone",
      label: "No phone number listed on Maps",
      severity: "medium",
    });
  }
  if (lead.reviewCount < 15) {
    gaps.push({
      code: "low_reviews",
      label: "Thin review base — low local-pack authority",
      severity: "medium",
    });
  }
  return gaps;
}

/**
 * Score a prospect 0-100. The ideal target has real-world trust and cash flow
 * (high rating, high review volume) paired with a poor digital footprint —
 * that combination is what makes the pitch land.
 */
export function scoreProspect(lead: Lead, audit: Audit): RankedLead {
  // Trust: rating above the 3.5 baseline, saturating at 5.0.
  const trust = lead.rating
    ? clamp(((lead.rating - 3.5) / 1.5) * 25, 0, 25)
    : 8;

  // Volume: review count on a log curve so 400 reviews doesn't drown 80.
  const volume = clamp((Math.log10(lead.reviewCount + 1) / Math.log10(500)) * 25, 0, 25);

  // Gap: how broken the web presence is.
  const presenceWeight: Record<WebPresence, number> = {
    none: 30,
    social_only: 24,
    weak: 15,
    strong: 4,
  };
  const severityBonus = audit.gaps.reduce((sum, g) => {
    if (g.severity === "critical") return sum + 0;
    if (g.severity === "high") return sum + 2.5;
    return sum + 1;
  }, 0);
  const gap = clamp(presenceWeight[audit.webPresence] + severityBonus, 0, 30);

  // Opportunity: money on the table, saturating at INR 2L/month.
  const opportunity = clamp((audit.revenueLostPerMonth / 200000) * 20, 0, 20);

  const score = Math.round(trust + volume + gap + opportunity);

  return {
    lead,
    audit,
    score,
    breakdown: {
      trust: round1(trust),
      volume: round1(volume),
      gap: round1(gap),
      opportunity: round1(opportunity),
    },
    verdict: verdictFor(score, audit),
  };
}

function verdictFor(score: number, audit: Audit): string {
  if (score >= 75) {
    return audit.webPresence === "none"
      ? "Prime target. Trusted business, zero web presence"
      : "Prime target. Strong demand, broken web layer";
  }
  if (score >= 55) return "Strong fit. Clear gap worth pitching";
  if (score >= 35) return "Worth a touch. Moderate upside";
  return "Low priority. Either well served or too little traction";
}

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

export function formatINR(amount: number): string {
  if (amount >= 10000000) return `₹${(amount / 10000000).toFixed(2)} Cr`;
  if (amount >= 100000) return `₹${(amount / 100000).toFixed(2)} L`;
  if (amount >= 1000) return `₹${(amount / 1000).toFixed(1)}k`;
  return `₹${amount}`;
}
