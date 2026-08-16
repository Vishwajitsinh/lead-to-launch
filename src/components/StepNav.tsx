"use client";

import { STEPS, useStore, type StepId } from "@/lib/store";

type State = ReturnType<typeof useStore.getState>;

/** True when the workflow has produced enough state to enter `step`. */
function isUnlocked(step: StepId, s: State): boolean {
  switch (step) {
    case 1:
      return true;
    case 2:
      return s.leads.length > 0;
    case 3:
      return s.audits.length > 0;
    case 4:
      return s.ranked.length > 0;
    case 5:
      return s.build !== null;
  }
}

/** True when the step has already produced its own output. */
function isDone(step: StepId, s: State): boolean {
  switch (step) {
    case 1:
      return s.leads.length > 0;
    case 2:
      return s.audits.length > 0;
    case 3:
      return s.ranked.length > 0;
    case 4:
      return s.build !== null;
    case 5:
      return s.outreach !== null;
  }
}

/** Short result summary shown under the step label once it has run. */
function summaryFor(step: StepId, s: State): string | null {
  switch (step) {
    case 1:
      return s.leads.length ? `${s.leads.length} leads` : null;
    case 2:
      return s.audits.length ? `${s.audits.length} audited` : null;
    case 3:
      return s.ranked.length ? `top score ${s.ranked[0]?.score ?? 0}` : null;
    case 4:
      return s.build ? (s.build.brief.aesthetic as string) : null;
    case 5:
      return s.outreach ? `${s.outreach.sequence.length}-day sequence` : null;
  }
}

export function StepNav() {
  const state = useStore();
  const { step, goTo, busy } = state;

  return (
    <nav aria-label="Workflow" className="flex items-stretch gap-1 overflow-x-auto">
      {STEPS.map((s, i) => {
        const unlocked = isUnlocked(s.id, state);
        const done = isDone(s.id, state);
        const active = s.id === step;
        const running = busy !== null && active;
        const summary = summaryFor(s.id, state);

        return (
          <div key={s.id} className="flex min-w-0 flex-1 items-center">
            <button
              type="button"
              disabled={!unlocked}
              aria-current={active ? "step" : undefined}
              onClick={() => goTo(s.id)}
              title={s.blurb}
              className={`group flex min-w-0 flex-1 flex-col gap-1 rounded-lg px-3 py-2 text-left transition ${
                active
                  ? "bg-surface"
                  : unlocked
                    ? "hover:bg-surface/70"
                    : "cursor-not-allowed opacity-55"
              }`}
            >
              <span className="flex items-center gap-2">
                <span
                  className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border text-[9px] font-medium tabular ${
                    done
                      ? "border-good/40 bg-good/10 text-good"
                      : active
                        ? "border-fg/40 text-fg"
                        : "border-line text-faint"
                  }`}
                >
                  {done ? "✓" : s.id}
                </span>
                <span
                  className={`truncate text-xs font-medium uppercase tracking-wider ${
                    active ? "text-fg" : unlocked ? "text-muted" : "text-faint"
                  }`}
                >
                  {s.label}
                </span>
                {running ? (
                  <span
                    aria-hidden="true"
                    className="h-1.5 w-1.5 shrink-0 animate-pulse rounded-full bg-fg"
                  />
                ) : null}
              </span>
              {/* The sub-line truncates badly in a narrow column, so it only
                  appears once there is room for it. */}
              <span className="hidden truncate pl-6 text-[11px] text-faint lg:block">
                {summary ?? s.blurb}
              </span>
            </button>

            {i < STEPS.length - 1 ? (
              <span
                aria-hidden="true"
                className={`hidden h-px w-4 shrink-0 sm:block ${
                  done ? "bg-good/40" : "bg-line"
                }`}
              />
            ) : null}
          </div>
        );
      })}
    </nav>
  );
}
