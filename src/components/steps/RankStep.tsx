"use client";

import { loadProspects, useStore } from "@/lib/store";
import { formatINR } from "@/lib/scoring";
import {
  Badge,
  Button,
  Card,
  Empty,
  SectionHeader,
  Stat,
} from "@/components/ui";
import type { Prospect, RankedLead } from "@/lib/types";

export function RankStep() {
  const s = useStore();

  async function run() {
    s.set({ busy: "rank", error: null });
    try {
      const res = await fetch("/api/rank", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ leads: s.leads, audits: s.audits }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Ranking failed");
      const ranked = data.ranked as RankedLead[];
      s.set({
        ranked,
        selectedLeadId: ranked[0]?.lead.id ?? null,
        busy: null,
      });
    } catch (error) {
      s.set({
        busy: null,
        error: error instanceof Error ? error.message : "Ranking failed",
      });
    }
  }

  /** Add one ranked lead to the pipeline without leaving the step. */
  async function track(row: RankedLead) {
    s.set({ busy: "crm", error: null });
    try {
      const res = await fetch("/api/crm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lead: row.lead,
          audit: row.audit,
          score: row.score,
          niche: s.niche,
          location: s.location,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Could not track prospect");
      const prospect = data.prospect as Prospect;
      s.set({
        prospects: [
          prospect,
          ...s.prospects.filter((p) => p.id !== prospect.id),
        ],
        busy: null,
      });
    } catch (error) {
      s.set({
        busy: null,
        error:
          error instanceof Error ? error.message : "Could not track prospect",
      });
    }
  }

  async function trackTopTen() {
    for (const row of s.ranked.slice(0, 10)) await track(row);
    await loadProspects();
  }

  const total = s.ranked.reduce((sum, r) => sum + r.audit.revenueLostPerMonth, 0);
  const tracked = new Set(s.prospects.map((p) => p.leadId));

  return (
    <div className="flex flex-col gap-6">
      <Card className="p-5">
        <SectionHeader
          title="Prospect ranking"
          description="Scores 0 to 100 on real-world trust, review volume, size of the web gap, and money left on the table. Pick a target to build for."
          actions={
            <>
              {s.ranked.length > 0 ? (
                <Button
                  variant="ghost"
                  onClick={trackTopTen}
                  loading={s.busy === "crm"}
                  disabled={s.busy !== null}
                >
                  Track top 10
                </Button>
              ) : null}
              <Button
                onClick={run}
                loading={s.busy === "rank"}
                disabled={s.busy !== null || s.audits.length === 0}
              >
                {s.busy === "rank" ? "Scoring" : "Rank prospects"}
              </Button>
            </>
          }
        />
      </Card>

      {s.ranked.length === 0 ? (
        <Empty title="No ranking yet">
          Score the audited list to build a leaderboard. The best targets have
          real-world trust and cash flow but no digital layer.
        </Empty>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-3">
            <Stat
              label="Prospects"
              value={s.ranked.length}
              hint={`${tracked.size} already tracked`}
            />
            <Stat
              label="Top score"
              value={s.ranked[0]?.score ?? 0}
              hint={s.ranked[0]?.lead.name}
              tone={(s.ranked[0]?.score ?? 0) >= 75 ? "good" : undefined}
            />
            <Stat
              label="Pipeline value / month"
              value={formatINR(total)}
              hint="If every gap were closed"
            />
          </div>

          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-sm">
                <thead className="sticky top-0 bg-raised">
                  <tr className="border-b border-line text-left text-[11px] uppercase tracking-wider text-faint">
                    <th className="px-4 py-3 font-medium">#</th>
                    <th className="px-4 py-3 font-medium">Business</th>
                    <th className="px-4 py-3 font-medium">Score</th>
                    <th
                      className="px-4 py-3 font-medium"
                      title="Trust, review volume, size of the web gap, opportunity"
                    >
                      Breakdown
                    </th>
                    <th className="px-4 py-3 text-right font-medium">
                      Lost / month
                    </th>
                    <th className="px-4 py-3 font-medium">Verdict</th>
                    <th className="px-4 py-3" />
                  </tr>
                </thead>
                <tbody>
                  {s.ranked.map((row, i) => {
                    const selected = row.lead.id === s.selectedLeadId;
                    return (
                      <tr
                        key={row.lead.id}
                        onClick={() => s.set({ selectedLeadId: row.lead.id })}
                        className={`cursor-pointer border-b border-line/60 transition last:border-0 hover:bg-surface ${
                          selected ? "bg-surface" : ""
                        }`}
                      >
                        <td className="px-4 py-3 font-mono text-xs text-faint tabular-nums">
                          {String(i + 1).padStart(2, "0")}
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-medium">{row.lead.name}</div>
                          <div className="text-xs text-faint">
                            {row.lead.rating ?? "—"}★ · {row.lead.reviewCount} reviews
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <ScoreBar score={row.score} />
                        </td>
                        <td className="px-4 py-3 font-mono text-xs text-muted tabular">
                          {row.breakdown.trust} / {row.breakdown.volume} /{" "}
                          {row.breakdown.gap} / {row.breakdown.opportunity}
                        </td>
                        <td className="px-4 py-3 text-right font-medium tabular">
                          {formatINR(row.audit.revenueLostPerMonth)}
                        </td>
                        <td className="px-4 py-3 text-xs text-muted">{row.verdict}</td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end gap-2">
                            {selected ? <Badge tone="good">Selected</Badge> : null}
                            {tracked.has(row.lead.id) ? (
                              <Badge>Tracked</Badge>
                            ) : (
                              <button
                                type="button"
                                disabled={s.busy !== null}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  void track(row);
                                }}
                                className="rounded-md border border-line px-2 py-1 text-xs text-muted transition hover:bg-bg hover:text-fg disabled:opacity-40"
                              >
                                Track
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>

          <div className="flex justify-end">
            <Button onClick={() => s.goTo(4)} disabled={!s.selectedLeadId}>
              Build a site for this lead →
            </Button>
          </div>
        </>
      )}
    </div>
  );
}

function ScoreBar({ score }: { score: number }) {
  const tone = score >= 75 ? "bg-good" : score >= 50 ? "bg-warn" : "bg-faint";
  return (
    <div className="flex items-center gap-2">
      <span className="w-8 font-semibold tabular-nums">{score}</span>
      <span className="h-1.5 w-24 overflow-hidden rounded-full bg-line">
        <span
          className={`block h-full rounded-full ${tone}`}
          style={{ width: `${score}%` }}
        />
      </span>
    </div>
  );
}
