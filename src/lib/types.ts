export type Channel = "whatsapp" | "email" | "instagram";

export type WebPresence = "none" | "social_only" | "weak" | "strong";

/** A Google review attached to a lead. Used as social proof on the built site. */
export interface Review {
  author: string;
  rating: number;
  text: string;
  relativeTime: string;
}

/** A business returned by the lead scraper (step 01). */
export interface Lead {
  id: string;
  name: string;
  address: string;
  phone: string | null;
  website: string | null;
  rating: number | null;
  reviewCount: number;
  category: string;
  lat: number;
  lng: number;
  mapsUrl: string | null;
  /** Up to five reviews Places returns with the listing. */
  reviews: Review[];
  /** True when the row came from the offline demo dataset instead of Places. */
  demo: boolean;
}

/** Result of the automated audit (step 02). */
export interface Audit {
  leadId: string;
  webPresence: WebPresence;
  /** Monthly revenue estimated to be lost to the digital gap, in INR. */
  revenueLostPerMonth: number;
  /** Monthly searches the business plausibly misses, used in the estimate. */
  missedSearches: number;
  gaps: Gap[];
  /** Milliseconds to first byte, when the site could be reached. */
  loadMs: number | null;
  mobileOptimized: boolean | null;
  hasBooking: boolean;
  checkedAt: string;
}

export interface Gap {
  code:
    | "no_website"
    | "no_https"
    | "slow_load"
    | "no_mobile"
    | "no_booking"
    | "no_phone"
    | "low_reviews"
    | "unclaimed_social";
  label: string;
  severity: "critical" | "high" | "medium";
}

/** Result of the ranking pass (step 03). */
export interface RankedLead {
  lead: Lead;
  audit: Audit;
  score: number;
  breakdown: {
    trust: number;
    volume: number;
    gap: number;
    opportunity: number;
  };
  verdict: string;
}

export type AestheticName =
  | "clinical"
  | "glass"
  | "industrial"
  | "hospitality"
  | "kinetic"
  | "editorial"
  | "aurora"
  | "minimal";

/** Pass one of the builder: the design direction, written before any copy. */
export interface DesignBrief {
  designRead: string;
  aesthetic: AestheticName;
  palette: PaletteName;
  vibe: string;
  heroAngle: string;
  sectionPlan: string[];
  copyGuidelines: string[];
  /** The full brief as a prompt the user can copy into any other tool. */
  builderPrompt: string;
}

export type PaletteName =
  | "forest"
  | "cobalt"
  | "terracotta"
  | "olive"
  | "rose"
  | "graphite";

/** Pass two of the builder: the page content, written against the brief. */
export interface SiteContent {
  hero: {
    headline: string;
    subheadline: string;
    primaryCta: string;
    secondaryCta: string;
  };
  stats: Array<{ value: string; label: string }>;
  services: Array<{ title: string; body: string }>;
  highlight: { title: string; body: string };
  reviewsHeading: string;
  faq: Array<{ question: string; answer: string }>;
  visit: { heading: string; body: string };
  whatsappMessage: string;
}

/** Result of the site + copy generator (step 04). */
export interface BuildResult {
  leadId: string;
  brief: DesignBrief;
  content: SiteContent;
  html: string;
  previewId: string;
  generatedAt: string;
}

export interface OutreachMessage {
  channel: Channel;
  subject?: string;
  body: string;
}

export interface FollowUp {
  day: 1 | 2 | 3 | 4 | 5;
  channel: Channel;
  intent: string;
  body: string;
}

/** Result of the outreach generator (step 05). */
export interface OutreachResult {
  leadId: string;
  tone: "hinglish" | "english";
  messages: OutreachMessage[];
  sequence: FollowUp[];
  generatedAt: string;
}

/* --------------------------------------------------------------- pipeline */

export type Stage =
  | "new"
  | "contacted"
  | "replied"
  | "demo_sent"
  | "negotiating"
  | "won"
  | "lost";

export interface Note {
  at: string;
  body: string;
}

export interface HistoryEntry {
  at: string;
  event: string;
}

/**
 * A tracked prospect. Flattened rather than holding the whole Lead and Audit,
 * so the pipeline file stays readable and does not carry review text that is
 * only useful at build time.
 */
export interface Prospect {
  id: string;
  leadId: string;
  name: string;
  phone: string | null;
  address: string;
  category: string;
  rating: number | null;
  reviewCount: number;
  website: string | null;
  mapsUrl: string | null;
  score: number;
  revenueLostPerMonth: number;
  webPresence: WebPresence;
  niche: string;
  location: string;
  stage: Stage;
  previewId: string | null;
  previewUrl: string | null;
  notes: Note[];
  nextActionAt: string | null;
  history: HistoryEntry[];
  createdAt: string;
  updatedAt: string;
}

export interface ScrapeRequest {
  niche: string;
  location: string;
  limit: number;
}

export interface ApiError {
  error: string;
  hint?: string;
}
