import type { Lead, ScrapeRequest } from "./types";

const PLACES_ENDPOINT = "https://places.googleapis.com/v1/places:searchText";

const FIELD_MASK = [
  "places.id",
  "places.displayName",
  "places.formattedAddress",
  "places.nationalPhoneNumber",
  "places.websiteUri",
  "places.rating",
  "places.userRatingCount",
  "places.primaryTypeDisplayName",
  "places.location",
  "places.googleMapsUri",
  "places.reviews",
].join(",");

interface PlacesResponse {
  places?: Array<{
    id: string;
    displayName?: { text?: string };
    formattedAddress?: string;
    nationalPhoneNumber?: string;
    websiteUri?: string;
    rating?: number;
    userRatingCount?: number;
    primaryTypeDisplayName?: { text?: string };
    location?: { latitude: number; longitude: number };
    googleMapsUri?: string;
    reviews?: Array<{
      authorAttribution?: { displayName?: string };
      rating?: number;
      text?: { text?: string };
      originalText?: { text?: string };
      relativePublishTimeDescription?: string;
    }>;
  }>;
  error?: { message?: string };
}

export function hasPlacesKey(): boolean {
  return Boolean(process.env.GOOGLE_MAPS_API_KEY);
}

export async function fetchLeads(req: ScrapeRequest): Promise<Lead[]> {
  if (!hasPlacesKey()) return demoLeads(req);

  const res = await fetch(PLACES_ENDPOINT, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": process.env.GOOGLE_MAPS_API_KEY as string,
      "X-Goog-FieldMask": FIELD_MASK,
    },
    body: JSON.stringify({
      textQuery: `${req.niche} in ${req.location}`,
      maxResultCount: Math.min(req.limit, 20),
      languageCode: "en",
    }),
  });

  const data = (await res.json()) as PlacesResponse;
  if (!res.ok) {
    throw new Error(
      data.error?.message ?? `Places API returned ${res.status}`,
    );
  }

  return (data.places ?? []).slice(0, req.limit).map((p) => ({
    id: p.id,
    name: p.displayName?.text ?? "Unnamed business",
    address: p.formattedAddress ?? "",
    phone: p.nationalPhoneNumber ?? null,
    website: p.websiteUri ?? null,
    rating: p.rating ?? null,
    reviewCount: p.userRatingCount ?? 0,
    category: p.primaryTypeDisplayName?.text ?? req.niche,
    lat: p.location?.latitude ?? 0,
    lng: p.location?.longitude ?? 0,
    mapsUrl: p.googleMapsUri ?? null,
    reviews: (p.reviews ?? [])
      .map((r) => ({
        author: r.authorAttribution?.displayName ?? "Google reviewer",
        rating: r.rating ?? 0,
        text: (r.text?.text ?? r.originalText?.text ?? "").trim(),
        relativeTime: r.relativePublishTimeDescription ?? "",
      }))
      .filter((r) => r.text.length > 0),
    demo: false,
  }));
}

/* -------------------------------------------------------------------------
 * Demo dataset
 *
 * Without a Places key the app still has to walk all five steps, so we
 * synthesise a plausible neighbourhood of businesses. Output is deterministic
 * for a given niche + location so the leaderboard is stable across reloads.
 * ---------------------------------------------------------------------- */

const CITY_CENTRES: Array<[RegExp, [number, number]]> = [
  [/mumbai|bandra|andheri|dadar|worli|thane/i, [19.076, 72.8777]],
  [/delhi|gurgaon|gurugram|noida|saket/i, [28.6139, 77.209]],
  [/bangalore|bengaluru|koramangala|indiranagar|whitefield/i, [12.9716, 77.5946]],
  [/hyderabad|gachibowli|banjara/i, [17.385, 78.4867]],
  [/pune|kothrud|baner|viman/i, [18.5204, 73.8567]],
  [/chennai|adyar|velachery/i, [13.0827, 80.2707]],
  [/kolkata|salt lake/i, [22.5726, 88.3639]],
  [/ahmedabad|surat|vadodara|rajkot/i, [23.0225, 72.5714]],
  [/jaipur|udaipur|jodhpur/i, [26.9124, 75.7873]],
];

const NAME_PREFIX = [
  "Shree", "New", "Royal", "Gupta", "Sharma", "City", "Star", "Green",
  "Smile", "Prime", "Metro", "Sunrise", "Elite", "Om", "Krishna", "Lotus",
];
const NAME_SUFFIX = [
  "Care", "Centre", "Point", "Studio", "Hub", "Works", "House", "Corner",
  "Clinic", "Services", "Solutions", "Co.",
];

const WEAK_SITES = [
  null,
  null,
  null,
  null,
  "https://www.facebook.com/{slug}",
  "https://www.instagram.com/{slug}",
  "https://{slug}.business.site",
  "https://www.justdial.com/listing/{slug}",
  "http://{slug}.weebly.com",
  "https://www.{slug}.in",
];

export function demoLeads(req: ScrapeRequest): Lead[] {
  const seed = hash(`${req.niche}|${req.location}`);
  const rand = mulberry32(seed);
  const [baseLat, baseLng] = centreFor(req.location, rand);
  const count = Math.min(Math.max(req.limit, 1), 40);

  const leads: Lead[] = [];
  for (let i = 0; i < count; i++) {
    const name = `${pick(NAME_PREFIX, rand)} ${titleCase(req.niche)} ${pick(NAME_SUFFIX, rand)}`;
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    const template = pick(WEAK_SITES, rand);
    // Skew toward businesses with real traction — those are the ones worth
    // pitching, and a flat distribution makes the leaderboard uninteresting.
    const reviewCount = Math.round(8 + Math.pow(rand(), 1.8) * 420);
    const rating = Math.round((3.4 + rand() * 1.6) * 10) / 10;

    leads.push({
      id: `demo-${seed.toString(36)}-${i}`,
      name,
      address: `${10 + Math.floor(rand() * 90)}, ${titleCase(req.location)}`,
      phone: rand() > 0.15 ? `+91 ${9000000000 + Math.floor(rand() * 999999999)}` : null,
      website: template ? template.replace("{slug}", slug) : null,
      rating,
      reviewCount,
      category: titleCase(req.niche),
      lat: baseLat + (rand() - 0.5) * 0.06,
      lng: baseLng + (rand() - 0.5) * 0.06,
      mapsUrl: null,
      reviews: demoReviews(req.niche, rand),
      demo: true,
    });
  }
  return leads;
}

const DEMO_REVIEWERS = [
  "Rhea Kulkarni", "Aftab Shaikh", "Meghna Iyer", "Vikrant Rane",
  "Sana Merchant", "Joel D'Souza", "Pranav Bhatt", "Ritika Nair",
];

const DEMO_REVIEW_BODIES = [
  "Walked in without an appointment and was seen in fifteen minutes. Staff explained the pricing before starting, which I appreciated.",
  "Been coming here for four years. Never once felt upsold. They tell you plainly when something can wait.",
  "Booked over the phone, got a same-day slot. Clean place, and they run on time, which is rare around here.",
  "My mother is nervous about appointments and they were patient with her the whole way through. That matters.",
  "Fair rates and they gave me a written estimate up front. Came in exactly at what was quoted.",
];

function demoReviews(niche: string, rand: () => number) {
  const count = 3 + Math.floor(rand() * 3);
  const used = new Set<number>();
  const reviews = [];
  for (let i = 0; i < count; i++) {
    let idx = Math.floor(rand() * DEMO_REVIEW_BODIES.length);
    while (used.has(idx)) idx = (idx + 1) % DEMO_REVIEW_BODIES.length;
    used.add(idx);
    reviews.push({
      author: pick(DEMO_REVIEWERS, rand),
      rating: rand() > 0.2 ? 5 : 4,
      text: DEMO_REVIEW_BODIES[idx],
      relativeTime: pick(["2 weeks ago", "a month ago", "3 months ago", "a year ago"], rand),
    });
  }
  return reviews;
}

function centreFor(location: string, rand: () => number): [number, number] {
  for (const [pattern, coords] of CITY_CENTRES) {
    if (pattern.test(location)) return coords;
  }
  // Unknown place name — drop the cluster somewhere plausible on the
  // subcontinent so the map still renders something coherent.
  return [19 + (rand() - 0.5) * 8, 77 + (rand() - 0.5) * 10];
}

function pick<T>(items: T[], rand: () => number): T {
  return items[Math.floor(rand() * items.length)];
}

function titleCase(s: string): string {
  return s
    .trim()
    .split(/\s+/)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(" ");
}

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
