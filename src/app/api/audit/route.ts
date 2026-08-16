import { NextResponse } from "next/server";
import {
  buildGaps,
  classifyPresence,
  estimateRevenueLost,
} from "@/lib/scoring";
import type { Audit, Lead } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 60;

const PROBE_TIMEOUT_MS = 6000;

export async function POST(request: Request) {
  let body: { leads?: Lead[]; niche?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const leads = body.leads ?? [];
  const niche = body.niche ?? "";
  if (!leads.length) {
    return NextResponse.json({ error: "`leads` is required." }, { status: 400 });
  }

  const audits = await Promise.all(
    leads.map((lead) => auditLead(lead, niche)),
  );

  const totalLost = audits.reduce((sum, a) => sum + a.revenueLostPerMonth, 0);
  return NextResponse.json({ audits, totalLost });
}

async function auditLead(lead: Lead, niche: string): Promise<Audit> {
  const presence = classifyPresence(lead.website);

  const probe = lead.demo
    ? demoProbe(lead, presence)
    : await probeSite(lead.website);

  const { revenueLostPerMonth, missedSearches } = estimateRevenueLost(
    lead,
    presence,
    niche,
  );

  const gaps = buildGaps({
    presence,
    lead,
    loadMs: probe.loadMs,
    https: probe.https,
    mobileOptimized: probe.mobileOptimized,
    hasBooking: probe.hasBooking,
  });

  return {
    leadId: lead.id,
    webPresence: presence,
    revenueLostPerMonth,
    missedSearches,
    gaps,
    loadMs: probe.loadMs,
    mobileOptimized: probe.mobileOptimized,
    hasBooking: probe.hasBooking,
    checkedAt: new Date().toISOString(),
  };
}

interface Probe {
  loadMs: number | null;
  https: boolean;
  mobileOptimized: boolean | null;
  hasBooking: boolean;
}

/** Fetch the site once and read load speed, viewport, and booking signals. */
async function probeSite(url: string | null): Promise<Probe> {
  if (!url) return { loadMs: null, https: false, mobileOptimized: null, hasBooking: false };

  const https = url.toLowerCase().startsWith("https://");
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), PROBE_TIMEOUT_MS);
  const started = Date.now();

  try {
    const res = await fetch(url, {
      signal: controller.signal,
      redirect: "follow",
      headers: { "User-Agent": "LeadLaunchAudit/1.0" },
    });
    const loadMs = Date.now() - started;
    const html = (await res.text()).slice(0, 200_000).toLowerCase();

    return {
      loadMs,
      https,
      mobileOptimized: /<meta[^>]+name=["']viewport["']/.test(html),
      hasBooking:
        /wa\.me|whatsapp|book now|book an appointment|calendly|appointment|enquir|schedule a/.test(
          html,
        ),
    };
  } catch {
    // Unreachable, TLS failure, or timed out — all read as "no working site".
    return { loadMs: null, https, mobileOptimized: null, hasBooking: false };
  } finally {
    clearTimeout(timer);
  }
}

/** Deterministic stand-in for the network probe on demo rows. */
function demoProbe(lead: Lead, presence: string): Probe {
  if (!lead.website) {
    return { loadMs: null, https: false, mobileOptimized: null, hasBooking: false };
  }
  const seed = [...lead.id].reduce((a, c) => a + c.charCodeAt(0), 0);
  const https = lead.website.startsWith("https://");
  return {
    loadMs: 900 + (seed % 4200),
    https,
    mobileOptimized: presence === "strong" ? seed % 3 !== 0 : seed % 4 === 0,
    hasBooking: presence === "strong" && seed % 5 === 0,
  };
}
