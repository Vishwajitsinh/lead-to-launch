"use client";

import { create } from "zustand";
import type { Generator } from "./llm";
import type {
  Audit,
  BuildResult,
  Lead,
  OutreachResult,
  Prospect,
  RankedLead,
} from "./types";

export type StepId = 1 | 2 | 3 | 4 | 5;

export const STEPS: Array<{ id: StepId; label: string; blurb: string }> = [
  { id: 1, label: "Scrape", blurb: "Pull local businesses from Maps" },
  { id: 2, label: "Audit", blurb: "Find the gaps, price the loss" },
  { id: 3, label: "Rank", blurb: "Score and sort the prospects" },
  { id: 4, label: "Build", blurb: "Generate a site they can see" },
  { id: 5, label: "Outreach", blurb: "Write the messages that land" },
];

interface State {
  step: StepId;
  niche: string;
  location: string;
  limit: number;

  leads: Lead[];
  source: "google_places" | "demo" | null;
  audits: Audit[];
  ranked: RankedLead[];
  selectedLeadId: string | null;
  build: BuildResult | null;
  buildGenerator: Generator | null;
  buildWarning: string | null;
  outreach: OutreachResult | null;
  outreachGenerator: Generator | null;
  outreachWarning: string | null;
  hinglish: boolean;

  /** Pipeline is a view alongside the wizard, not a sixth step. */
  view: "wizard" | "pipeline";
  prospects: Prospect[];
  prospectsLoaded: boolean;

  busy: null | "scrape" | "audit" | "rank" | "build" | "outreach" | "crm";
  error: string | null;

  set: (patch: Partial<State>) => void;
  goTo: (step: StepId) => void;
  reset: () => void;
}

const initial = {
  step: 1 as StepId,
  niche: "Dentist",
  location: "Bandra, Mumbai",
  limit: 20,
  leads: [] as Lead[],
  source: null,
  audits: [] as Audit[],
  ranked: [] as RankedLead[],
  selectedLeadId: null,
  build: null,
  buildGenerator: null,
  buildWarning: null,
  outreach: null,
  outreachGenerator: null,
  outreachWarning: null,
  hinglish: true,
  view: "wizard" as const,
  prospects: [] as Prospect[],
  prospectsLoaded: false,
  busy: null,
  error: null,
};

export const useStore = create<State>((set) => ({
  ...initial,
  set: (patch) => set(patch),
  goTo: (step) => set({ step, view: "wizard", error: null }),
  reset: () => set({ ...initial }),
}));

/** Pull the pipeline from disk. Safe to call repeatedly. */
export async function loadProspects(): Promise<void> {
  const { set } = useStore.getState();
  try {
    const res = await fetch("/api/crm");
    const data = await res.json();
    if (!res.ok) throw new Error(data.error ?? "Could not load the pipeline");
    set({ prospects: data.prospects as Prospect[], prospectsLoaded: true });
  } catch (error) {
    set({
      prospectsLoaded: true,
      error: error instanceof Error ? error.message : "Could not load pipeline",
    });
  }
}

export function selectedRanked(state: State): RankedLead | null {
  if (!state.selectedLeadId) return null;
  return state.ranked.find((r) => r.lead.id === state.selectedLeadId) ?? null;
}
