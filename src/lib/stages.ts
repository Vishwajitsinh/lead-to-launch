import type { Stage } from "./types";

/**
 * Pipeline stages. Kept apart from `crm.ts` because that module touches the
 * filesystem: importing the stage list into a client component must not drag
 * `node:fs` into the browser bundle.
 */
export const STAGES: Array<{ id: Stage; label: string; hint: string }> = [
  { id: "new", label: "New", hint: "Scored and worth a touch" },
  { id: "contacted", label: "Contacted", hint: "First message sent" },
  { id: "replied", label: "Replied", hint: "They answered" },
  { id: "demo_sent", label: "Demo sent", hint: "They have the link" },
  { id: "negotiating", label: "Negotiating", hint: "Talking price or scope" },
  { id: "won", label: "Won", hint: "Signed" },
  { id: "lost", label: "Lost", hint: "Dead for now" },
];

export function stageLabel(stage: Stage): string {
  return STAGES.find((s) => s.id === stage)?.label ?? stage;
}
