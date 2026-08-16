import { NextResponse } from "next/server";
import {
  listProspects,
  removeProspect,
  summarise,
  updateProspect,
} from "@/lib/crm";
import type { Stage } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;

  let body: {
    stage?: Stage;
    note?: string;
    nextActionAt?: string | null;
    previewId?: string | null;
    previewUrl?: string | null;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const prospect = await updateProspect(id, body);
  if (!prospect) {
    return NextResponse.json({ error: "Prospect not found" }, { status: 404 });
  }

  const prospects = await listProspects();
  return NextResponse.json({ prospect, summary: summarise(prospects) });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const removed = await removeProspect(id);
  if (!removed) {
    return NextResponse.json({ error: "Prospect not found" }, { status: 404 });
  }

  const prospects = await listProspects();
  return NextResponse.json({ ok: true, summary: summarise(prospects) });
}
