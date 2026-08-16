"use client";

import { useStore } from "@/lib/store";
import { formatINR } from "@/lib/scoring";
import {
  Badge,
  Button,
  Card,
  Empty,
  SectionHeader,
  Skeleton,
  Stat,
} from "@/components/ui";
import type { Audit, Gap } from "@/lib/types";

const PRESENCE_LABEL: Record<string, string> = {
  none: "No website",
  social_only: "Social page only",
  weak: "Weak builder site",
  strong: "Real website",
};

export function AuditStep() {
  const s = useStore();

  async function run() {
    s.set({ busy: "audit", error: null });
    try {
      const res = await fetch("/api/audit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ leads: s.leads, niche: s.niche }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Audit failed");
      s.set({ audits: data.audits as Audit[], ranked: [], busy: null });
    } catch (error) {
      s.set({
        busy: null,
        error: error instanceof Error ? error.message : "Audit failed",
      });
    }
  }

  const byId = new Map(s.leads.map((l) => [l.id, l]));
  const totalLost = s.audits.reduce((sum, a) => sum + a.revenueLostPerMonth, 0);
  const critical = s.audits.filter((a) =>
    a.gaps.some((g) => g.severity === "critical"),
  ).length;

  return (
    <div className="flex flex-col gap-6">
      <Card className="p-5">
        <SectionHeader
          title="Automated business audit"
          description="Fetches each site and measures load speed, mobile viewport, HTTPS and whether any booking layer exists, then prices the gap against local search demand."
          actions={
            <Button
              onClick={run}
              loading={s.busy === "audit"}
              disabled={s.busy !== null || s.leads.length === 0}
            >
              {s.busy === "audit"
                ? "Auditing"
                : `Audit ${s.leads.length} businesses`}
            </Button>
          }
        />
      </Card>

      {s.busy === "audit" && s.audits.length === 0 ? (
        <div className="grid gap-3 md:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-52" />
          ))}
        </div>
      ) : s.audits.length === 0 ? (
        <Empty title="No audit yet">
          Run it to price every gap in the list. Businesses with real review
          volume and no working website are where the money is.
        </Empty>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-3">
            <Stat
              label="Audited"
              value={s.audits.length}
              hint="Sites fetched and measured"
            />
            <Stat
              label="Critical gaps"
              value={critical}
              hint="No website, or social only"
              tone={critical > 0 ? "bad" : undefined}
            />
            <Stat
              label="Total lost / month"
              value={formatINR(totalLost)}
              hint="Across every business in the list"
            />
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            {[...s.audits]
              .sort((a, b) => b.revenueLostPerMonth - a.revenueLostPerMonth)
              .map((audit) => {
                const lead = byId.get(audit.leadId);
                if (!lead) return null;
                return (
                  <Card key={audit.leadId} className="p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="font-medium">{lead.name}</div>
                        <div className="text-xs text-faint">
                          {lead.rating ?? "—"}★ · {lead.reviewCount} reviews
                        </div>
                      </div>
                      <Badge
                        tone={
                          audit.webPresence === "strong"
                            ? "good"
                            : audit.webPresence === "none"
                              ? "bad"
                              : "warn"
                        }
                      >
                        {PRESENCE_LABEL[audit.webPresence]}
                      </Badge>
                    </div>

                    <div className="mt-4 flex items-baseline gap-2">
                      <span className="text-2xl font-semibold tabular-nums">
                        {formatINR(audit.revenueLostPerMonth)}
                      </span>
                      <span className="text-xs text-muted">
                        est. lost / month · {audit.missedSearches} searches missed
                      </span>
                    </div>

                    <ul className="mt-4 flex flex-col gap-1.5">
                      {audit.gaps.map((gap) => (
                        <GapRow key={gap.code} gap={gap} />
                      ))}
                      {audit.gaps.length === 0 ? (
                        <li className="text-sm text-muted">
                          No material gaps found — poor prospect.
                        </li>
                      ) : null}
                    </ul>

                    {audit.loadMs !== null ? (
                      <div className="mt-3 text-xs text-faint">
                        Time to first byte: {(audit.loadMs / 1000).toFixed(2)}s
                      </div>
                    ) : null}
                  </Card>
                );
              })}
          </div>

          <div className="flex justify-end">
            <Button onClick={() => s.goTo(3)}>Continue to ranking →</Button>
          </div>
        </>
      )}
    </div>
  );
}

function GapRow({ gap }: { gap: Gap }) {
  const dot = {
    critical: "bg-bad",
    high: "bg-warn",
    medium: "bg-faint",
  }[gap.severity];
  return (
    <li className="flex items-start gap-2 text-sm text-muted">
      <span className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${dot}`} />
      {gap.label}
    </li>
  );
}
