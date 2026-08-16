import { NextResponse } from "next/server";
import { fetchLeads, hasPlacesKey } from "@/lib/places";
import type { ScrapeRequest } from "@/lib/types";

export const runtime = "nodejs";

export async function POST(request: Request) {
  let body: Partial<ScrapeRequest>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const niche = (body.niche ?? "").trim();
  const location = (body.location ?? "").trim();
  const limit = Math.min(Math.max(Number(body.limit) || 20, 1), 40);

  if (!niche || !location) {
    return NextResponse.json(
      { error: "Both `niche` and `location` are required." },
      { status: 400 },
    );
  }

  try {
    const leads = await fetchLeads({ niche, location, limit });
    return NextResponse.json({
      leads,
      source: hasPlacesKey() ? "google_places" : "demo",
      query: { niche, location, limit },
    });
  } catch (error) {
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Scrape failed",
        hint: "Check GOOGLE_MAPS_API_KEY, or unset it to use the offline demo dataset.",
      },
      { status: 502 },
    );
  }
}
