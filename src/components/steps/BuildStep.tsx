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
import type { AestheticName, BuildResult } from "@/lib/types";

type Tab = "preview" | "brief" | "copy" | "code";

const TABS: Array<{ id: Tab; label: string }> = [
  { id: "preview", label: "Preview" },
  { id: "brief", label: "Design brief" },
  { id: "copy", label: "Copy" },
  { id: "code", label: "Code" },
];

/** Families the user can force, overriding the brief's own pick. */
const FAMILIES: Array<{ id: AestheticName | "auto"; label: string }> = [
  { id: "auto", label: "Auto (let the brief decide)" },
  { id: "clinical", label: "Clinical minimal" },
  { id: "glass", label: "Soft glass" },
  { id: "industrial", label: "Industrial utility" },
  { id: "hospitality", label: "Warm hospitality" },
  { id: "kinetic", label: "High energy" },
  { id: "editorial", label: "Editorial" },
  { id: "aurora", label: "Aurora gradient" },
  { id: "minimal", label: "Gallery minimal" },
];

export function BuildStep() {
  const s = useStore();
  const [tab, setTab] = useState<Tab>("preview");
  const [family, setFamily] = useState<AestheticName | "auto">("auto");

  const target = s.ranked.find((r) => r.lead.id === s.selectedLeadId) ?? null;

  async function run() {
    if (!target) return;
    s.set({ busy: "build", error: null });
    try {
      const res = await fetch("/api/build", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lead: target.lead,
          audit: target.audit,
          ...(family === "auto" ? {} : { aesthetic: family }),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Build failed");
      const build = data.build as BuildResult;
      s.set({
        build,
        buildGenerator: data.generator,
        buildWarning: data.warning ?? null,
        outreach: null,
        busy: null,
      });
      setTab("preview");

      // If this lead is already tracked, the pipeline card should carry the
      // demo link straight away.
      const tracked = s.prospects.find((p) => p.leadId === target.lead.id);
      if (tracked) {
        const previewUrl = `${window.location.origin}/preview/${build.previewId}`;
        const res2 = await fetch(`/api/crm/${tracked.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            previewId: build.previewId,
            previewUrl,
            stage: tracked.stage === "new" ? "demo_sent" : tracked.stage,
          }),
        });
        if (res2.ok) {
          const patched = await res2.json();
          useStore.setState({
            prospects: useStore
              .getState()
              .prospects.map((p) =>
                p.id === tracked.id ? patched.prospect : p,
              ),
          });
        }
      }
    } catch (error) {
      s.set({
        busy: null,
        error: error instanceof Error ? error.message : "Build failed",
      });
    }
  }

  if (!target) {
    return <Empty>Pick a prospect on the ranking step first.</Empty>;
  }

  const build = s.build;
  const previewUrl = build ? `/preview/${build.previewId}` : null;
  const reviewCount = target.lead.reviews.length;

  return (
    <div className="flex flex-col gap-6">
      <Card className="p-5">
        <SectionHeader
          title={`Building for ${target.lead.name}`}
          description={`Two passes: a design brief for this trade, then the page written against it. ${
            reviewCount > 0
              ? `${reviewCount} real Google reviews go into the layout.`
              : "No review text available for this listing."
          }`}
          actions={
            <>
              <select
                value={family}
                onChange={(e) =>
                  setFamily(e.target.value as AestheticName | "auto")
                }
                disabled={s.busy !== null}
                className="rounded-lg border border-line bg-bg px-2.5 py-2 text-xs text-muted"
                title="Design family"
                aria-label="Design family"
              >
                {FAMILIES.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.label}
                  </option>
                ))}
              </select>
              <GeneratorBadge
                generator={s.buildGenerator}
                warning={s.buildWarning}
              />
              <Button
                onClick={run}
                loading={s.busy === "build"}
                disabled={s.busy !== null}
              >
                {s.busy === "build"
                  ? "Generating"
                  : build
                    ? "Regenerate"
                    : "Generate site"}
              </Button>
            </>
          }
        />
      </Card>

      {s.buildWarning ? <Notice>{s.buildWarning}</Notice> : null}

      {s.busy === "build" && !build ? (
        <div className="flex flex-col gap-3">
          <Skeleton className="h-9 w-64" />
          <Skeleton className="h-[520px]" />
        </div>
      ) : !build ? (
        <Empty title="Nothing generated yet">
          The first pass picks a design family, a palette and a hero angle from
          this business&apos;s own reviews. The second writes the page against
          that brief.
        </Empty>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`rounded-lg px-3 py-1.5 text-sm transition ${
                  tab === t.id
                    ? "bg-surface text-fg"
                    : "text-muted hover:bg-surface hover:text-fg"
                }`}
              >
                {t.label}
              </button>
            ))}
            <div className="ml-auto flex items-center gap-2">
              {previewUrl ? (
                <>
                  <CopyButton
                    value={
                      typeof window !== "undefined"
                        ? `${window.location.origin}${previewUrl}`
                        : previewUrl
                    }
                    label="Copy demo link"
                  />
                  <a
                    href={previewUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-md border border-line px-2.5 py-1 text-xs font-medium text-muted transition hover:bg-surface hover:text-fg"
                  >
                    Open in new tab
                  </a>
                </>
              ) : null}
            </div>
          </div>

          {tab === "preview" && previewUrl ? (
            <Card className="overflow-hidden p-0">
              <iframe
                src={previewUrl}
                title="Generated site preview"
                className="h-[720px] w-full border-0"
              />
            </Card>
          ) : null}

          {tab === "brief" ? (
            <div className="flex flex-col gap-3">
              <Card className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium">{build.brief.designRead}</p>
                    <p className="mt-2 text-sm text-muted">{build.brief.vibe}</p>
                  </div>
                  <Badge>{build.brief.palette}</Badge>
                </div>
                <p className="mt-4 text-sm text-muted">
                  <span className="text-fg">Hero angle. </span>
                  {build.brief.heroAngle}
                </p>
              </Card>

              <div className="grid gap-3 md:grid-cols-2">
                <Card className="p-5">
                  <h4 className="text-xs font-medium uppercase tracking-wide text-faint">
                    Section plan
                  </h4>
                  <ol className="mt-3 flex flex-col gap-2">
                    {build.brief.sectionPlan.map((item, i) => (
                      <li key={item} className="flex gap-3 text-sm text-muted">
                        <span className="font-mono text-xs text-faint">
                          {String(i + 1).padStart(2, "0")}
                        </span>
                        {item}
                      </li>
                    ))}
                  </ol>
                </Card>
                <Card className="p-5">
                  <h4 className="text-xs font-medium uppercase tracking-wide text-faint">
                    Copy rules
                  </h4>
                  <ul className="mt-3 flex flex-col gap-2">
                    {build.brief.copyGuidelines.map((item) => (
                      <li key={item} className="flex gap-2 text-sm text-muted">
                        <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-faint" />
                        {item}
                      </li>
                    ))}
                  </ul>
                </Card>
              </div>

              <Card className="overflow-hidden">
                <div className="flex items-center justify-between border-b border-line px-4 py-2">
                  <span className="text-xs text-faint">
                    Portable prompt — paste this into any other tool
                  </span>
                  <CopyButton value={build.brief.builderPrompt} label="Copy prompt" />
                </div>
                <p className="whitespace-pre-wrap p-4 text-sm leading-relaxed text-muted">
                  {build.brief.builderPrompt}
                </p>
              </Card>
            </div>
          ) : null}

          {tab === "copy" ? (
            <div className="flex flex-col gap-3">
              <Card className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-semibold">
                      {build.content.hero.headline}
                    </h3>
                    <p className="mt-2 text-sm text-muted">
                      {build.content.hero.subheadline}
                    </p>
                  </div>
                  <CopyButton
                    value={`${build.content.hero.headline}\n\n${build.content.hero.subheadline}`}
                  />
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  {build.content.stats.map((stat) => (
                    <Badge key={stat.label}>
                      {stat.value} · {stat.label}
                    </Badge>
                  ))}
                </div>
                <div className="mt-4 text-xs text-faint">
                  CTA:{" "}
                  <span className="text-fg">
                    {build.content.hero.primaryCta}
                  </span>{" "}
                  / {build.content.hero.secondaryCta}
                </div>
              </Card>

              {build.content.services.map((service) => (
                <Card key={service.title} className="p-5">
                  <div className="flex items-start justify-between gap-3">
                    <h4 className="font-medium">{service.title}</h4>
                    <CopyButton value={`${service.title}\n\n${service.body}`} />
                  </div>
                  <p className="mt-2 text-sm text-muted">{service.body}</p>
                </Card>
              ))}

              {build.content.faq.map((item) => (
                <Card key={item.question} className="p-5">
                  <div className="flex items-start justify-between gap-3">
                    <h4 className="font-medium">{item.question}</h4>
                    <CopyButton value={`${item.question}\n\n${item.answer}`} />
                  </div>
                  <p className="mt-2 text-sm text-muted">{item.answer}</p>
                </Card>
              ))}
            </div>
          ) : null}

          {tab === "code" ? (
            <Card className="overflow-hidden">
              <div className="flex items-center justify-between border-b border-line px-4 py-2">
                <span className="font-mono text-xs text-faint">
                  index.html · {(build.html.length / 1024).toFixed(1)} KB ·
                  self-contained
                </span>
                <CopyButton value={build.html} label="Copy HTML" />
              </div>
              <pre className="max-h-[560px] overflow-auto bg-surface p-4 font-mono text-xs leading-relaxed text-muted">
                <code>{build.html}</code>
              </pre>
            </Card>
          ) : null}

          <div className="flex justify-end">
            <Button onClick={() => s.goTo(5)}>Write the outreach →</Button>
          </div>
        </>
      )}
    </div>
  );
}
