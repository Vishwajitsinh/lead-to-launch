import { NextResponse } from "next/server";
import { addProspect, listProspects, summarise } from "@/lib/crm";
import type { Audit, Lead } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const prospects = await listProspects();
  return NextResponse.json({ prospects, summary: summarise(prospects) });
}

export async function POST(request: Request) {
  let body: {
    lead?: Lead;
    audit?: Audit;
    score?: number;
    niche?: string;
    location?: string;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { lead, audit } = body;
  if (!lead || !audit) {
    return NextResponse.json(
      { error: "Both `lead` and `audit` are required." },
      { status: 400 },
    );
  }

  const prospect = await addProspect({
    lead,
    audit,
    score: body.score ?? 0,
    niche: body.niche ?? lead.category,
    location: body.location ?? lead.address,
  });

  const prospects = await listProspects();
  return NextResponse.json({ prospect, summary: summarise(prospects) });
}
