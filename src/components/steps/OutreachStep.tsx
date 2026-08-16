"use client";

import { useState } from "react";
import { useStore } from "@/lib/store";
import {
  Badge,
  Button,
  Card,
  CopyButton,
  Empty,
  GeneratorBadge,
  Notice,
  SectionHeader,
  Skeleton,
} from "@/components/ui";
import type { Channel, OutreachResult } from "@/lib/types";

const CHANNELS: Array<{ id: Channel; label: string }> = [
  { id: "whatsapp", label: "WhatsApp" },
  { id: "email", label: "Email" },
  { id: "instagram", label: "Instagram" },
];

export function OutreachStep() {
  const s = useStore();
  const [channel, setChannel] = useState<Channel>("whatsapp");

  const target = s.ranked.find((r) => r.lead.id === s.selectedLeadId) ?? null;

  async function run() {
    if (!target || !s.build) return;
    s.set({ busy: "outreach", error: null });
    try {
      const demoUrl = `${window.location.origin}/preview/${s.build.previewId}`;
      const res = await fetch("/api/outreach", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lead: target.lead,
          audit: target.audit,
          demoUrl,
          hinglish: s.hinglish,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Outreach generation failed");
      s.set({
        outreach: data.outreach as OutreachResult,
        outreachGenerator: data.generator,
        outreachWarning: data.warning ?? null,
        busy: null,
      });
    } catch (error) {
      s.set({
        busy: null,
        error:
          error instanceof Error ? error.message : "Outreach generation failed",
      });
    }
  }

  if (!target || !s.build) {
    return <Empty>Generate a site on step 04 first — the demo link is the pitch.</Empty>;
  }

  const active = s.outreach?.messages.find((m) => m.channel === channel);

  return (
    <div className="flex flex-col gap-6">
      <Card className="p-5">
        <SectionHeader
          title={`Outreach for ${target.lead.name}`}
          description="Three opening messages plus a five-day follow-up sequence, each carrying the demo link and citing this business's real numbers."
          actions={
            <>
              <button
                type="button"
                onClick={() => s.set({ hinglish: !s.hinglish })}
                className="rounded-lg border border-line px-3 py-2 text-xs font-medium text-muted transition hover:bg-surface hover:text-fg"
                title="Switch the writing language"
              >
                {s.hinglish ? "Hinglish" : "English"}
              </button>
              <GeneratorBadge
                generator={s.outreachGenerator}
                warning={s.outreachWarning}
              />
              <Button
                onClick={run}
                loading={s.busy === "outreach"}
                disabled={s.busy !== null}
              >
                {s.busy === "outreach"
                  ? "Writing"
                  : s.outreach
                    ? "Regenerate"
                    : "Generate outreach"}
              </Button>
            </>
          }
        />
      </Card>

      {s.outreachWarning ? <Notice>{s.outreachWarning}</Notice> : null}

      {s.busy === "outreach" && !s.outreach ? (
        <div className="flex flex-col gap-3">
          <Skeleton className="h-9 w-72" />
          <Skeleton className="h-40" />
          <Skeleton className="h-32" />
        </div>
      ) : !s.outreach ? (
        <Empty title="No messages yet">
          Generate the sequence to start reaching out. Every message opens with
          a real detail from their listing and hands them the demo link.
        </Empty>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2">
            {CHANNELS.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setChannel(c.id)}
                className={`rounded-lg px-3 py-1.5 text-sm transition ${
                  channel === c.id
                    ? "bg-surface text-fg"
                    : "text-muted hover:bg-surface hover:text-fg"
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>

          {active ? (
            <Card className="p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  {active.subject ? (
                    <div className="mb-2 text-sm font-medium">
                      Subject: {active.subject}
                    </div>
                  ) : null}
                </div>
                <CopyButton
                  value={
                    active.subject
                      ? `Subject: ${active.subject}\n\n${active.body}`
                      : active.body
                  }
                  label="Copy message"
                />
              </div>
              <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed text-fg">
                {active.body}
              </pre>
            </Card>
          ) : null}

          <div>
            <h3 className="mb-3 text-xs font-medium uppercase tracking-wide text-faint">
              5-day follow-up sequence
            </h3>
            <div className="flex flex-col gap-3">
              {s.outreach.sequence.map((step) => (
                <Card key={`${step.day}-${step.channel}`} className="p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <span className="rounded-md bg-surface px-2 py-0.5 font-mono text-xs text-muted">
                        Day {step.day}
                      </span>
                      <Badge>{channelLabel(step.channel)}</Badge>
                      <span className="text-xs text-faint">{step.intent}</span>
                    </div>
                    <CopyButton value={step.body} />
                  </div>
                  <pre className="mt-3 whitespace-pre-wrap font-sans text-sm leading-relaxed text-muted">
                    {step.body}
                  </pre>
                </Card>
              ))}
            </div>
          </div>

          <div className="flex justify-between">
            <Button variant="ghost" onClick={() => s.goTo(1)}>
              ← Start a new search
            </Button>
            <CopyButton
              value={exportAll(s.outreach)}
              label="Copy full sequence"
            />
          </div>
        </>
      )}
    </div>
  );
}

function channelLabel(channel: Channel): string {
  return CHANNELS.find((c) => c.id === channel)?.label ?? channel;
}

function exportAll(outreach: OutreachResult): string {
  const openers = outreach.messages
    .map(
      (m) =>
        `## ${channelLabel(m.channel)}\n${m.subject ? `Subject: ${m.subject}\n` : ""}\n${m.body}`,
    )
    .join("\n\n");
  const sequence = outreach.sequence
    .map(
      (s) =>
        `## Day ${s.day} · ${channelLabel(s.channel)} — ${s.intent}\n\n${s.body}`,
    )
    .join("\n\n");
  return `# Opening messages\n\n${openers}\n\n# Follow-up sequence\n\n${sequence}\n`;
}
