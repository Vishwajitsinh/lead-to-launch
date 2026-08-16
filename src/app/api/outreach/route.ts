import { NextResponse } from "next/server";
import { generateJson, type Generator, type JsonSchema } from "@/lib/llm";
import { templateOutreach } from "@/lib/fallback";
import { scrubCopy } from "@/lib/copy";
import { formatINR } from "@/lib/scoring";
import type { Audit, FollowUp, Lead, OutreachMessage } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 300;

const SYSTEM = `You write cold outreach for an agency that builds websites for Indian local businesses.

The recipient is a busy owner who gets spam all day. What earns a reply is a specific observation about their business plus something already built for them.

- Open with a real detail from their listing (rating, review count, locality). Never open with "Hope you are doing well".
- Name the gap plainly, then hand them the free demo link. The link is the whole pitch.
- No hype, no fake urgency, no invented statistics beyond the numbers supplied.
- WhatsApp: short, lowercase-friendly, line breaks, at most one emoji.
- Email: subject plus 120-160 words, sign off as [Your name].
- Instagram DM: two or three sentences, casual.
- Hinglish means natural Roman-script Hindi-English mixing the way people actually message in urban India — not translated English.`;

const MESSAGE_ITEM = {
  type: "object",
  properties: {
    channel: { type: "string", enum: ["whatsapp", "email", "instagram"] },
    subject: { type: "string", description: "Email subject, or empty string for other channels." },
    body: { type: "string" },
  },
  required: ["channel", "subject", "body"],
  additionalProperties: false,
} as const;

const SCHEMA: JsonSchema = {
  type: "object",
  properties: {
    messages: {
      type: "array",
      description: "Exactly three opening messages: whatsapp, email, instagram.",
      items: MESSAGE_ITEM,
    },
    sequence: {
      type: "array",
      description:
        "A five-day follow-up sequence, one entry per day, escalating then closing politely on day 5.",
      items: {
        type: "object",
        properties: {
          day: { type: "integer", enum: [1, 2, 3, 4, 5] },
          channel: { type: "string", enum: ["whatsapp", "email", "instagram"] },
          intent: { type: "string", description: "One short line on what this touch is doing." },
          body: { type: "string" },
        },
        required: ["day", "channel", "intent", "body"],
        additionalProperties: false,
      },
    },
  },
  required: ["messages", "sequence"],
  additionalProperties: false,
};

export async function POST(request: Request) {
  let body: {
    lead?: Lead;
    audit?: Audit;
    demoUrl?: string;
    hinglish?: boolean;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { lead, audit } = body;
  const hinglish = body.hinglish !== false;
  const demoUrl = body.demoUrl || "http://localhost:3000/preview/demo";

  if (!lead || !audit) {
    return NextResponse.json(
      { error: "Both `lead` and `audit` are required." },
      { status: 400 },
    );
  }

  const generated = await generateJson<{
    messages: OutreachMessage[];
    sequence: FollowUp[];
  }>({
    system: SYSTEM,
    prompt: buildPrompt(lead, audit, demoUrl, hinglish),
    schema: SCHEMA,
  });

  // A model failure degrades to the offline template rather than breaking the
  // step — the warning tells the user which engine dropped out and why.
  const result = scrubCopy(
    generated.data ?? templateOutreach(lead, audit, demoUrl, hinglish),
  );
  const generator: Generator = generated.generator;

  // The schema allows an empty subject on non-email channels; drop it so the
  // UI doesn't render an empty field.
  const messages = result.messages.map((m) =>
    m.channel === "email" ? m : { ...m, subject: undefined },
  );

  return NextResponse.json({
    outreach: {
      leadId: lead.id,
      tone: hinglish ? "hinglish" : "english",
      messages,
      sequence: result.sequence,
      generatedAt: new Date().toISOString(),
    },
    generator,
    warning: generated.warning,
  });
}

function buildPrompt(
  lead: Lead,
  audit: Audit,
  demoUrl: string,
  hinglish: boolean,
): string {
  const gaps = audit.gaps.map((g) => `- ${g.label}`).join("\n") || "- none recorded";
  return `Write outreach for this prospect.

Business: ${lead.name}
Category: ${lead.category}
Location: ${lead.address}
Google rating: ${lead.rating ?? "unrated"} from ${lead.reviewCount} reviews
Current web presence: ${audit.webPresence}
Estimated revenue lost per month: ${formatINR(audit.revenueLostPerMonth)}
Estimated searches missed per month: ${audit.missedSearches}

Gaps found in the audit:
${gaps}

Demo site already built for them: ${demoUrl}

Language: ${hinglish ? "Hinglish (Roman script, natural Hindi-English mix)" : "English"}.
Include the demo link in every message that has room for it.`;
}
