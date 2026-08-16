"use client";

import { useEffect, useState } from "react";
import { STAGES } from "@/lib/stages";
import { formatINR } from "@/lib/scoring";
import { loadProspects, useStore } from "@/lib/store";
import { Badge, Button, Card, Empty, Skeleton, Stat } from "@/components/ui";
import type { Prospect, Stage } from "@/lib/types";

/** Column accent per stage. Semantic state, not decoration. */
const STAGE_TONE: Record<Stage, string> = {
  new: "bg-faint",
  contacted: "bg-warn",
  replied: "bg-warn",
  demo_sent: "bg-accent",
  negotiating: "bg-accent",
  won: "bg-good",
  lost: "bg-bad",
};

export function PipelineView() {
  const s = useStore();
  const [openId, setOpenId] = useState<string | null>(null);

  useEffect(() => {
    if (!s.prospectsLoaded) void loadProspects();
  }, [s.prospectsLoaded]);

  async function patch(id: string, body: Record<string, unknown>) {
    s.set({ busy: "crm", error: null });
    try {
      const res = await fetch(`/api/crm/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Update failed");
      s.set({
        prospects: s.prospects.map((p) =>
          p.id === id ? (data.prospect as Prospect) : p,
        ),
        busy: null,
      });
    } catch (error) {
      s.set({
        busy: null,
        error: error instanceof Error ? error.message : "Update failed",
      });
    }
  }

  async function remove(id: string) {
    s.set({ busy: "crm", error: null });
    try {
      const res = await fetch(`/api/crm/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error ?? "Delete failed");
      }
      s.set({ prospects: s.prospects.filter((p) => p.id !== id), busy: null });
      setOpenId(null);
    } catch (error) {
      s.set({
        busy: null,
        error: error instanceof Error ? error.message : "Delete failed",
      });
    }
  }

  if (!s.prospectsLoaded) {
    return (
      <div className="flex flex-col gap-5">
        <div className="grid gap-3 sm:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-[86px]" />
          ))}
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-28" />
          ))}
        </div>
      </div>
    );
  }

  if (s.prospects.length === 0) {
    return (
      <Empty title="No prospects tracked yet">
        Rank a list on step 03, then use <span className="text-fg">Track</span>{" "}
        on a row (or <span className="text-fg">Track top 10</span>) to start
        working them here.
      </Empty>
    );
  }

  const open = s.prospects.filter(
    (p) => p.stage !== "won" && p.stage !== "lost",
  );
  const openValue = open.reduce((sum, p) => sum + p.revenueLostPerMonth, 0);
  const wonValue = s.prospects
    .filter((p) => p.stage === "won")
    .reduce((sum, p) => sum + p.revenueLostPerMonth, 0);
  const overdue = s.prospects.filter(
    (p) =>
      p.nextActionAt &&
      p.stage !== "won" &&
      p.stage !== "lost" &&
      new Date(p.nextActionAt) < new Date(),
  ).length;

  return (
    <div className="flex flex-col gap-5">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat
          label="Open prospects"
          value={open.length}
          hint={`${s.prospects.length} tracked in total`}
        />
        <Stat
          label="Open pipeline"
          value={formatINR(openValue)}
          hint="Estimated lost revenue per month"
        />
        <Stat
          label="Won"
          value={formatINR(wonValue)}
          hint="Signed, per month"
          tone={wonValue > 0 ? "good" : undefined}
        />
        <Stat
          label="Follow-ups due"
          value={overdue}
          hint={overdue ? "Past their date" : "Nothing overdue"}
          tone={overdue > 0 ? "bad" : undefined}
        />
      </div>

      {/* Board scrolls horizontally rather than squeezing seven columns. */}
      <div className="-mx-5 overflow-x-auto px-5 pb-2">
        <div className="flex min-w-max gap-3">
          {STAGES.map((stage) => {
            const inStage = s.prospects.filter((p) => p.stage === stage.id);
            const value = inStage.reduce(
              (sum, p) => sum + p.revenueLostPerMonth,
              0,
            );
            return (
              <section
                key={stage.id}
                className="flex w-[264px] shrink-0 flex-col gap-2"
                aria-label={stage.label}
              >
                <div className="flex items-center gap-2 px-1">
                  <span
                    aria-hidden="true"
                    className={`h-1.5 w-1.5 rounded-full ${STAGE_TONE[stage.id]}`}
                  />
                  <span className="text-xs font-medium tracking-wide text-fg">
                    {stage.label}
                  </span>
                  <span className="font-mono text-[11px] text-faint tabular">
                    {inStage.length}
                  </span>
                  {value > 0 ? (
                    <span className="ml-auto text-[11px] text-faint tabular">
                      {formatINR(value)}
                    </span>
                  ) : null}
                </div>

                <div className="flex min-h-[72px] flex-col gap-2 rounded-xl border border-dashed border-line/70 p-2">
                  {inStage.length === 0 ? (
                    <p className="px-1 py-3 text-center text-[11px] text-faint">
                      {stage.hint}
                    </p>
                  ) : (
                    inStage.map((prospect) => (
                      <ProspectCard
                        key={prospect.id}
                        prospect={prospect}
                        expanded={openId === prospect.id}
                        onToggle={() =>
                          setOpenId(openId === prospect.id ? null : prospect.id)
                        }
                        onStage={(next) => patch(prospect.id, { stage: next })}
                        onNote={(note) => patch(prospect.id, { note })}
                        onNextAction={(date) =>
                          patch(prospect.id, { nextActionAt: date })
                        }
                        onRemove={() => remove(prospect.id)}
                        busy={s.busy === "crm"}
                      />
                    ))
                  )}
                </div>
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function ProspectCard({
  prospect,
  expanded,
  onToggle,
  onStage,
  onNote,
  onNextAction,
  onRemove,
  busy,
}: {
  prospect: Prospect;
  expanded: boolean;
  onToggle: () => void;
  onStage: (stage: Stage) => void;
  onNote: (note: string) => void;
  onNextAction: (date: string | null) => void;
  onRemove: () => void;
  busy: boolean;
}) {
  const [note, setNote] = useState("");
  const overdue =
    prospect.nextActionAt !== null &&
    prospect.stage !== "won" &&
    prospect.stage !== "lost" &&
    new Date(prospect.nextActionAt) < new Date();

  return (
    <Card interactive className="overflow-hidden">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={expanded}
        className="w-full px-3 py-2.5 text-left"
      >
        <div className="flex items-start justify-between gap-2">
          <span className="line-clamp-2 text-[13px] font-medium leading-snug">
            {prospect.name}
          </span>
          <span
            title="Prospect score"
            className="shrink-0 rounded-md border border-line px-1.5 py-0.5 font-mono text-[10px] text-muted tabular"
          >
            {prospect.score}
          </span>
        </div>

        <div className="mt-1.5 text-xs font-medium text-fg tabular">
          {formatINR(prospect.revenueLostPerMonth)}
          <span className="font-normal text-faint"> / month</span>
        </div>

        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          {prospect.rating ? (
            <span className="text-[11px] text-faint tabular">
              {prospect.rating}★ · {prospect.reviewCount}
            </span>
          ) : null}
          {prospect.previewUrl ? <Badge tone="good">Demo</Badge> : null}
          {overdue ? <Badge tone="bad">Due</Badge> : null}
        </div>
      </button>

      {expanded ? (
        <div className="flex flex-col gap-3 border-t border-line px-3 py-3">
          <p className="text-[11px] leading-relaxed text-muted">
            {prospect.address}
          </p>

          <div className="flex flex-wrap gap-1.5">
            {prospect.phone ? (
              <>
                <LinkChip
                  href={`https://wa.me/${prospect.phone.replace(/\D/g, "")}`}
                >
                  WhatsApp
                </LinkChip>
                <LinkChip href={`tel:${prospect.phone.replace(/\s/g, "")}`}>
                  Call
                </LinkChip>
              </>
            ) : null}
            {prospect.previewUrl ? (
              <LinkChip href={prospect.previewUrl}>Demo site</LinkChip>
            ) : null}
            {prospect.mapsUrl ? (
              <LinkChip href={prospect.mapsUrl}>Maps</LinkChip>
            ) : null}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <label className="flex flex-col gap-1">
              <span className="text-[10px] uppercase tracking-wider text-faint">
                Stage
              </span>
              <select
                value={prospect.stage}
                disabled={busy}
                onChange={(e) => onStage(e.target.value as Stage)}
                className="rounded-md border border-line bg-bg px-2 py-1.5 text-xs text-fg"
              >
                {STAGES.map((stage) => (
                  <option key={stage.id} value={stage.id}>
                    {stage.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-[10px] uppercase tracking-wider text-faint">
                Follow up
              </span>
              <input
                type="date"
                disabled={busy}
                value={prospect.nextActionAt?.slice(0, 10) ?? ""}
                onChange={(e) =>
                  onNextAction(
                    e.target.value ? new Date(e.target.value).toISOString() : null,
                  )
                }
                className={`rounded-md border bg-bg px-2 py-1.5 text-xs ${
                  overdue ? "border-bad/40 text-bad" : "border-line text-fg"
                }`}
              />
            </label>
          </div>

          {prospect.notes.length ? (
            <ul className="flex flex-col gap-1.5 border-l border-line pl-2.5">
              {prospect.notes.slice(-4).map((n) => (
                <li key={n.at} className="text-[11px] leading-relaxed text-muted">
                  <span className="text-faint">
                    {new Date(n.at).toLocaleDateString()}{" "}
                  </span>
                  {n.body}
                </li>
              ))}
            </ul>
          ) : null}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!note.trim()) return;
              onNote(note);
              setNote("");
            }}
            className="flex gap-1.5"
          >
            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Add a note"
              className="min-w-0 flex-1 rounded-md border border-line bg-bg px-2 py-1.5 text-xs text-fg placeholder:text-faint"
            />
            <Button
              type="submit"
              variant="ghost"
              size="sm"
              disabled={busy || !note.trim()}
            >
              Save
            </Button>
          </form>

          <button
            type="button"
            onClick={onRemove}
            disabled={busy}
            className="self-start text-[11px] text-faint underline underline-offset-2 transition hover:text-bad"
          >
            Remove from pipeline
          </button>
        </div>
      ) : null}
    </Card>
  );
}

function LinkChip({ href, children }: { href: string; children: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="rounded-md border border-line px-2 py-1 text-[11px] text-muted transition hover:bg-surface hover:text-fg"
    >
      {children}
    </a>
  );
}
