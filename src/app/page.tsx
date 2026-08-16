"use client";

import { useEffect } from "react";
import { StepNav } from "@/components/StepNav";
import { PipelineView } from "@/components/PipelineView";
import { ThemeToggle } from "@/components/ui";
import { ScrapeStep } from "@/components/steps/ScrapeStep";
import { AuditStep } from "@/components/steps/AuditStep";
import { RankStep } from "@/components/steps/RankStep";
import { BuildStep } from "@/components/steps/BuildStep";
import { OutreachStep } from "@/components/steps/OutreachStep";
import { STEPS, loadProspects, useStore } from "@/lib/store";

export default function Home() {
  const s = useStore();
  const current = STEPS.find((step) => step.id === s.step);

  // The pipeline count lives in the header, so it loads with the app rather
  // than only when the pipeline view opens.
  useEffect(() => {
    if (!s.prospectsLoaded) void loadProspects();
  }, [s.prospectsLoaded]);

  const openCount = s.prospects.filter(
    (p) => p.stage !== "won" && p.stage !== "lost",
  ).length;

  return (
    <div className="flex min-h-full flex-col">
      <header className="sticky top-0 z-30 border-b border-line bg-bg/85 backdrop-blur">
        <div className="mx-auto flex h-14 w-full max-w-7xl items-center gap-4 px-5">
          <div className="flex items-baseline gap-2.5">
            <span className="text-sm font-semibold tracking-tight">
              Lead <span className="text-faint">→</span> Launch
            </span>
            <span className="hidden text-xs text-faint sm:inline">
              AI website agency console
            </span>
          </div>

          <div className="ml-auto flex items-center gap-2">
            <div className="flex items-center rounded-lg border border-line p-0.5">
              <button
                type="button"
                onClick={() => s.set({ view: "wizard" })}
                className={`rounded-md px-3 py-1 text-xs font-medium transition ${
                  s.view === "wizard"
                    ? "bg-surface text-fg"
                    : "text-muted hover:text-fg"
                }`}
              >
                Workflow
              </button>
              <button
                type="button"
                onClick={() => s.set({ view: "pipeline" })}
                className={`flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-medium transition ${
                  s.view === "pipeline"
                    ? "bg-surface text-fg"
                    : "text-muted hover:text-fg"
                }`}
              >
                Pipeline
                {openCount > 0 ? (
                  <span className="rounded-full bg-accent px-1.5 py-0.5 font-mono text-[10px] leading-none text-accent-fg">
                    {openCount}
                  </span>
                ) : null}
              </button>
            </div>
            <ThemeToggle />
          </div>
        </div>

        {s.view === "wizard" ? (
          <div className="mx-auto w-full max-w-7xl px-5 pb-2">
            <StepNav />
          </div>
        ) : null}
      </header>

      <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-5 px-5 py-6">
        {s.view === "wizard" && s.leads.length > 0 ? (
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-faint">
            <span className="text-fg">{s.niche}</span>
            <span>in</span>
            <span className="text-fg">{s.location}</span>
            <Dot />
            <span>{s.leads.length} leads</span>
            {s.audits.length ? (
              <>
                <Dot />
                <span>{s.audits.length} audited</span>
              </>
            ) : null}
            <Dot />
            <span>
              {s.source === "google_places" ? "Google Places" : "Demo dataset"}
            </span>
          </div>
        ) : null}

        {s.source === "demo" && s.view === "wizard" ? (
          <div className="rounded-lg border border-warn/30 bg-warn/5 px-4 py-2.5 text-xs leading-relaxed text-warn">
            Running on the offline demo dataset. Set{" "}
            <code className="font-mono">GOOGLE_MAPS_API_KEY</code> in{" "}
            <code className="font-mono">.env.local</code> for real Google Places
            results.
          </div>
        ) : null}

        {s.error ? (
          <div
            role="alert"
            className="flex items-start justify-between gap-4 rounded-lg border border-bad/30 bg-bad/5 px-4 py-2.5 text-sm text-bad"
          >
            <span>{s.error}</span>
            <button
              type="button"
              onClick={() => s.set({ error: null })}
              className="shrink-0 text-xs underline underline-offset-2"
            >
              Dismiss
            </button>
          </div>
        ) : null}

        <div>
          <h1 className="text-lg font-semibold tracking-tight">
            {s.view === "pipeline"
              ? "Pipeline"
              : `${String(s.step).padStart(2, "0")} · ${current?.label}`}
          </h1>
          <p className="mt-0.5 text-sm text-muted">
            {s.view === "pipeline"
              ? "Every prospect you are working, and what happens next."
              : current?.blurb}
          </p>
        </div>

        <main className="flex-1 pb-16">
          {s.view === "pipeline" ? (
            <PipelineView />
          ) : (
            <>
              {s.step === 1 ? <ScrapeStep /> : null}
              {s.step === 2 ? <AuditStep /> : null}
              {s.step === 3 ? <RankStep /> : null}
              {s.step === 4 ? <BuildStep /> : null}
              {s.step === 5 ? <OutreachStep /> : null}
            </>
          )}
        </main>
      </div>
    </div>
  );
}

function Dot() {
  return <span aria-hidden="true">·</span>;
}
