"use client";

import dynamic from "next/dynamic";
import { useStore } from "@/lib/store";
import {
  Badge,
  Button,
  Card,
  Empty,
  Field,
  Input,
  Stat,
  TableSkeleton,
} from "@/components/ui";
import type { Lead } from "@/lib/types";

const MapView = dynamic(() => import("@/components/MapView"), {
  ssr: false,
  loading: () => (
    <div className="h-[420px] w-full animate-pulse rounded-xl border border-line bg-surface" />
  ),
});

const PRESETS = [
  ["Dentist", "Bandra, Mumbai"],
  ["Plumber", "Koramangala, Bangalore"],
  ["Cafe", "Saket, Delhi"],
  ["Gym", "Kothrud, Pune"],
] as const;

export function ScrapeStep() {
  const s = useStore();

  async function run() {
    s.set({ busy: "scrape", error: null });
    try {
      const res = await fetch("/api/scrape", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          niche: s.niche,
          location: s.location,
          limit: s.limit,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Scrape failed");
      s.set({
        leads: data.leads as Lead[],
        source: data.source,
        audits: [],
        ranked: [],
        build: null,
        outreach: null,
        selectedLeadId: null,
        busy: null,
      });
    } catch (error) {
      s.set({
        busy: null,
        error: error instanceof Error ? error.message : "Scrape failed",
      });
    }
  }

  const noSite = s.leads.filter((l) => !l.website).length;

  return (
    <div className="flex flex-col gap-6">
      <Card className="p-5">
        <div className="grid gap-4 sm:grid-cols-[1fr_1fr_auto_auto] sm:items-end">
          <Field label="Niche">
            <Input
              value={s.niche}
              onChange={(e) => s.set({ niche: e.target.value })}
              placeholder="Dentist"
            />
          </Field>
          <Field label="Location">
            <Input
              value={s.location}
              onChange={(e) => s.set({ location: e.target.value })}
              placeholder="Bandra, Mumbai"
            />
          </Field>
          <Field label="Limit">
            <Input
              type="number"
              min={1}
              max={40}
              value={s.limit}
              onChange={(e) => s.set({ limit: Number(e.target.value) })}
              className="w-24"
            />
          </Field>
          <Button
            onClick={run}
            loading={s.busy === "scrape"}
            disabled={s.busy !== null || !s.niche || !s.location}
          >
            {s.busy === "scrape" ? "Scraping" : "Scrape leads"}
          </Button>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="text-xs text-faint">Try:</span>
          {PRESETS.map(([niche, location]) => (
            <button
              key={niche}
              type="button"
              onClick={() => s.set({ niche, location })}
              className="rounded-full border border-line px-2.5 py-0.5 text-xs text-muted transition hover:bg-surface hover:text-fg"
            >
              {niche} · {location}
            </button>
          ))}
        </div>
      </Card>

      {s.busy === "scrape" && s.leads.length === 0 ? (
        <TableSkeleton rows={6} />
      ) : s.leads.length === 0 ? (
        <Empty title="No leads yet">
          Pick a niche and a location, then run the scraper. Every business
          Google Maps knows about in that area comes back with its rating,
          review count, and whether it has a website.
        </Empty>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-4">
            <Stat label="Leads found" value={s.leads.length} />
            <Stat label="No website" value={noSite} />
            <Stat
              label="Avg rating"
              value={avg(s.leads.map((l) => l.rating ?? 0)).toFixed(1)}
            />
            <Stat
              label="Source"
              value={
                s.source === "google_places" ? "Google Places" : "Demo dataset"
              }
            />
          </div>

          <Card className="overflow-hidden p-1">
            <MapView
              leads={s.leads}
              selectedId={s.selectedLeadId}
              onSelect={(id) => s.set({ selectedLeadId: id })}
            />
          </Card>

          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-sm">
                <thead className="sticky top-0 bg-raised">
                  <tr className="border-b border-line text-left text-[11px] uppercase tracking-wider text-faint">
                    <th className="px-4 py-3 font-medium">Business</th>
                    <th className="px-4 py-3 text-right font-medium">Rating</th>
                    <th className="px-4 py-3 text-right font-medium">Reviews</th>
                    <th className="px-4 py-3 font-medium">Phone</th>
                    <th className="px-4 py-3 font-medium">Website</th>
                  </tr>
                </thead>
                <tbody>
                  {s.leads.map((lead) => (
                    <tr
                      key={lead.id}
                      onClick={() => s.set({ selectedLeadId: lead.id })}
                      className={`cursor-pointer border-b border-line/60 transition last:border-0 hover:bg-surface ${
                        s.selectedLeadId === lead.id ? "bg-surface" : ""
                      }`}
                    >
                      <td className="px-4 py-3">
                        <div className="font-medium">{lead.name}</div>
                        <div className="text-xs text-faint">{lead.address}</div>
                      </td>
                      <td className="px-4 py-3 text-right tabular">
                        {lead.rating ?? "-"}
                      </td>
                      <td className="px-4 py-3 text-right tabular">
                        {lead.reviewCount}
                      </td>
                      <td className="px-4 py-3 text-muted tabular">
                        {lead.phone ?? "-"}
                      </td>
                      <td className="px-4 py-3">
                        {lead.website ? (
                          <Badge tone="good">Has site</Badge>
                        ) : (
                          <Badge tone="bad">None</Badge>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          <div className="flex justify-end">
            <Button onClick={() => s.goTo(2)}>Continue to audit →</Button>
          </div>
        </>
      )}
    </div>
  );
}

function avg(values: number[]): number {
  const real = values.filter((v) => v > 0);
  if (!real.length) return 0;
  return real.reduce((a, b) => a + b, 0) / real.length;
}
