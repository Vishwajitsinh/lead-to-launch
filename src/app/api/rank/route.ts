import { NextResponse } from "next/server";
import { scoreProspect } from "@/lib/scoring";
import type { Audit, Lead } from "@/lib/types";

export const runtime = "nodejs";

export async function POST(request: Request) {
  let body: { leads?: Lead[]; audits?: Audit[] };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const leads = body.leads ?? [];
  const audits = body.audits ?? [];
  if (!leads.length || !audits.length) {
    return NextResponse.json(
      { error: "Both `leads` and `audits` are required." },
      { status: 400 },
    );
  }

  const auditById = new Map(audits.map((a) => [a.leadId, a]));
  const ranked = leads
    .map((lead) => {
      const audit = auditById.get(lead.id);
      return audit ? scoreProspect(lead, audit) : null;
    })
    .filter((r): r is NonNullable<typeof r> => r !== null)
    .sort((a, b) => b.score - a.score);

  return NextResponse.json({
    ranked,
    topScore: ranked[0]?.score ?? 0,
    totalOpportunity: ranked.reduce(
      (sum, r) => sum + r.audit.revenueLostPerMonth,
      0,
    ),
  });
}
