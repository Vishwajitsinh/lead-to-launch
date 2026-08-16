import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { stageLabel } from "./stages";
import type { Audit, Lead, Prospect, Stage } from "./types";

/**
 * File-backed prospect store.
 *
 * This is a local-first tool, so the pipeline lives in a JSON file next to the
 * project rather than a database: it survives restarts, it is trivially
 * inspectable, and it can be copied or checked into a private repo. Writes go
 * through a temp file and a rename so an interrupted write cannot truncate the
 * pipeline.
 */

const DATA_DIR = path.join(process.cwd(), ".data");
const DATA_FILE = path.join(DATA_DIR, "prospects.json");

/** Writes are serialised through this chain so concurrent calls cannot race. */
let writeChain: Promise<unknown> = Promise.resolve();

async function readAll(): Promise<Prospect[]> {
  try {
    const raw = await readFile(DATA_FILE, "utf8");
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as Prospect[]) : [];
  } catch (error) {
    // A missing file is the normal empty state, not a failure.
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw error;
  }
}

async function writeAll(prospects: Prospect[]): Promise<void> {
  await mkdir(DATA_DIR, { recursive: true });
  const tmp = `${DATA_FILE}.${process.pid}.tmp`;
  await writeFile(tmp, JSON.stringify(prospects, null, 2), "utf8");
  await rename(tmp, DATA_FILE);
}

/** Run a read-modify-write against the store without interleaving. */
function mutate<T>(fn: (prospects: Prospect[]) => Promise<T> | T): Promise<T> {
  const next = writeChain.then(async () => {
    const prospects = await readAll();
    return fn(prospects);
  });
  // Keep the chain alive even when a caller's mutation rejects.
  writeChain = next.catch(() => undefined);
  return next;
}

export function listProspects(): Promise<Prospect[]> {
  return readAll();
}

export async function addProspect(input: {
  lead: Lead;
  audit: Audit;
  score: number;
  niche: string;
  location: string;
}): Promise<Prospect> {
  return mutate(async (prospects) => {
    const existing = prospects.find((p) => p.leadId === input.lead.id);
    if (existing) return existing;

    const now = new Date().toISOString();
    const prospect: Prospect = {
      id: `p_${input.lead.id}`,
      leadId: input.lead.id,
      name: input.lead.name,
      phone: input.lead.phone,
      address: input.lead.address,
      category: input.lead.category,
      rating: input.lead.rating,
      reviewCount: input.lead.reviewCount,
      website: input.lead.website,
      mapsUrl: input.lead.mapsUrl,
      score: input.score,
      revenueLostPerMonth: input.audit.revenueLostPerMonth,
      webPresence: input.audit.webPresence,
      niche: input.niche,
      location: input.location,
      stage: "new",
      previewId: null,
      previewUrl: null,
      notes: [],
      nextActionAt: null,
      history: [{ at: now, event: "Added to pipeline" }],
      createdAt: now,
      updatedAt: now,
    };

    await writeAll([prospect, ...prospects]);
    return prospect;
  });
}

export async function updateProspect(
  id: string,
  patch: {
    stage?: Stage;
    note?: string;
    nextActionAt?: string | null;
    previewId?: string | null;
    previewUrl?: string | null;
  },
): Promise<Prospect | null> {
  return mutate(async (prospects) => {
    const index = prospects.findIndex((p) => p.id === id);
    if (index === -1) return null;

    const now = new Date().toISOString();
    const current = prospects[index];
    const next: Prospect = { ...current, updatedAt: now };

    if (patch.stage && patch.stage !== current.stage) {
      next.stage = patch.stage;
      next.history = [
        ...current.history,
        { at: now, event: `Moved to ${stageLabel(patch.stage)}` },
      ];
    }
    if (patch.note?.trim()) {
      next.notes = [...current.notes, { at: now, body: patch.note.trim() }];
    }
    if (patch.nextActionAt !== undefined) next.nextActionAt = patch.nextActionAt;
    if (patch.previewId !== undefined) next.previewId = patch.previewId;
    if (patch.previewUrl !== undefined) {
      next.previewUrl = patch.previewUrl;
      if (patch.previewUrl && current.previewUrl !== patch.previewUrl) {
        next.history = [...next.history, { at: now, event: "Demo site built" }];
      }
    }

    prospects[index] = next;
    await writeAll(prospects);
    return next;
  });
}

export async function removeProspect(id: string): Promise<boolean> {
  return mutate(async (prospects) => {
    const remaining = prospects.filter((p) => p.id !== id);
    if (remaining.length === prospects.length) return false;
    await writeAll(remaining);
    return true;
  });
}

/** Headline numbers for the pipeline view. */
export function summarise(prospects: Prospect[]) {
  const open = prospects.filter((p) => p.stage !== "won" && p.stage !== "lost");
  const won = prospects.filter((p) => p.stage === "won");
  return {
    total: prospects.length,
    open: open.length,
    won: won.length,
    openValue: open.reduce((sum, p) => sum + p.revenueLostPerMonth, 0),
    wonValue: won.reduce((sum, p) => sum + p.revenueLostPerMonth, 0),
    overdue: prospects.filter(
      (p) =>
        p.nextActionAt !== null &&
        p.stage !== "won" &&
        p.stage !== "lost" &&
        new Date(p.nextActionAt) < new Date(),
    ).length,
  };
}
