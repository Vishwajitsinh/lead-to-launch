import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { AESTHETIC_NAMES, aestheticMenu } from "@/lib/aesthetics";
import { PALETTE_NAMES } from "@/lib/design";
import { templateBrief, templateContent } from "@/lib/fallback";
import { generateJson, type Generator, type JsonSchema } from "@/lib/llm";
import { formatINR } from "@/lib/scoring";
import { renderSite, savePreview } from "@/lib/site";
import { scrubCopy } from "@/lib/copy";
import type {
  AestheticName,
  Audit,
  DesignBrief,
  Lead,
  SiteContent,
} from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 300;

/* ----------------------------------------------- pass 1: design direction */

const BRIEF_SYSTEM = `You are an art director briefing a build for a local service business landing page.

Your output is the design direction, written before any page copy exists. Decide what this specific business should look and sound like, based on its category, its neighbourhood, and what its reviewers actually praise.

Rules:
- Pick the aesthetic family that fits the trade, then a palette inside it. A dental clinic is not a barbershop is not a plumber, and they should not come out looking like the same page.
- The aesthetic drives the whole page: a clinical family gets calm hairline surfaces, an industrial one gets heavy uppercase type and square corners, a glass one gets frosted panels over a wash. Choose it on what the customer needs to feel, not on what looks impressive.
- The page has one job: get a phone-first visitor to send a WhatsApp message. Every section either builds trust or removes friction.
- Reject decoration. No section numbering, no scroll cues, no version labels, no locale strips, no invented statistics.
- Never use an em dash. Use a period, a comma, or a regular hyphen.
- Write the builderPrompt as a complete, standalone brief someone could paste into any design tool and get this same page back.`;

const BRIEF_SCHEMA: JsonSchema = {
  type: "object",
  properties: {
    designRead: {
      type: "string",
      description:
        "One line: 'Reading this as: <page kind> for <audience>, with a <vibe> language.'",
    },
    aesthetic: {
      type: "string",
      enum: AESTHETIC_NAMES,
      description: "Design family that suits this trade.",
    },
    palette: {
      type: "string",
      enum: PALETTE_NAMES,
      description: "Palette family that suits this trade.",
    },
    vibe: { type: "string", description: "One sentence on the visual language." },
    heroAngle: {
      type: "string",
      description: "What the hero must land in one line, and why that angle for this business.",
    },
    sectionPlan: {
      type: "array",
      description: "Four to six sections in page order, each named with its job.",
      items: { type: "string" },
    },
    copyGuidelines: {
      type: "array",
      description: "Three to five rules for the copywriter, specific to this business.",
      items: { type: "string" },
    },
    builderPrompt: {
      type: "string",
      description:
        "The full brief as a standalone prompt: audience, tone, palette, sections, what to avoid.",
    },
  },
  required: [
    "designRead", "aesthetic", "palette", "vibe", "heroAngle",
    "sectionPlan", "copyGuidelines", "builderPrompt",
  ],
  additionalProperties: false,
};

/* --------------------------------------------------- pass 2: page content */

const CONTENT_SYSTEM = `You write landing page copy for Indian local service businesses, working to a design brief you have been given.

The reader is on a phone, possibly in pain or in a hurry, deciding whether to message this business or the next one on Google Maps.

Rules:
- Headline: max 8 words. Subheadline: max 20 words. Both must survive being read in two seconds.
- Cite real numbers from the listing. Never invent a statistic, a year, an award, or a certification.
- Services describe what the customer gets, not what the business owns.
- No filler verbs (elevate, seamless, unleash, revolutionize). No "welcome to our website". No stock phrases about passion or excellence.
- Never use an em dash. Use a period, a comma, or a regular hyphen.
- FAQ answers are one or two plain sentences that remove a real reason to hesitate.`;

const CONTENT_SCHEMA: JsonSchema = {
  type: "object",
  properties: {
    hero: {
      type: "object",
      properties: {
        headline: { type: "string", description: "Max 8 words." },
        subheadline: { type: "string", description: "Max 20 words, cites the real rating or review count." },
        primaryCta: { type: "string", description: "Max 3 words, WhatsApp booking." },
        secondaryCta: { type: "string", description: "Max 3 words, phone call." },
      },
      required: ["headline", "subheadline", "primaryCta", "secondaryCta"],
      additionalProperties: false,
    },
    stats: {
      type: "array",
      description: "Exactly 3 facts that are true from the listing. No invented figures.",
      items: {
        type: "object",
        properties: {
          value: { type: "string", description: "Short, e.g. 'Same day' or '12 min'." },
          label: { type: "string", description: "Max 5 words." },
        },
        required: ["value", "label"],
        additionalProperties: false,
      },
    },
    services: {
      type: "array",
      description: "Four or five services. The first is the flagship.",
      items: {
        type: "object",
        properties: {
          title: { type: "string", description: "Max 4 words." },
          body: { type: "string", description: "One or two sentences, max 25 words." },
        },
        required: ["title", "body"],
        additionalProperties: false,
      },
    },
    highlight: {
      type: "object",
      description: "The section heading and lede that introduce the services grid.",
      properties: {
        title: { type: "string", description: "Max 8 words." },
        body: { type: "string", description: "Max 25 words." },
      },
      required: ["title", "body"],
      additionalProperties: false,
    },
    reviewsHeading: { type: "string", description: "Max 8 words, no filler." },
    faq: {
      type: "array",
      description: "Three or four questions a hesitant customer actually asks.",
      items: {
        type: "object",
        properties: {
          question: { type: "string" },
          answer: { type: "string", description: "One or two sentences." },
        },
        required: ["question", "answer"],
        additionalProperties: false,
      },
    },
    visit: {
      type: "object",
      properties: {
        heading: { type: "string", description: "Max 6 words." },
        body: { type: "string", description: "Max 25 words. Landmarks beat street names." },
      },
      required: ["heading", "body"],
      additionalProperties: false,
    },
    whatsappMessage: {
      type: "string",
      description: "The message pre-filled when the visitor taps the CTA, written as the customer.",
    },
  },
  required: [
    "hero", "stats", "services", "highlight",
    "reviewsHeading", "faq", "visit", "whatsappMessage",
  ],
  additionalProperties: false,
};

export async function POST(request: Request) {
  let body: { lead?: Lead; audit?: Audit; aesthetic?: AestheticName };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { lead, audit } = body;
  if (!lead || !audit) {
    return NextResponse.json(
      { error: "Both `lead` and `audit` are required." },
      { status: 400 },
    );
  }

  const warnings: string[] = [];

  // Pass 1 — decide the design direction before writing a word of copy.
  const briefResult = await generateJson<DesignBrief>({
    system: BRIEF_SYSTEM,
    prompt: briefPrompt(lead, audit),
    schema: BRIEF_SCHEMA,
    maxTokens: 8000,
  });
  if (briefResult.warning) warnings.push(briefResult.warning);
  const brief = briefResult.data ?? templateBrief(lead);

  // An explicit family from the caller wins over the model's pick.
  if (body.aesthetic && AESTHETIC_NAMES.includes(body.aesthetic)) {
    brief.aesthetic = body.aesthetic;
  }

  // Pass 2 — write the page against that direction.
  const contentResult = await generateJson<SiteContent>({
    system: CONTENT_SYSTEM,
    prompt: contentPrompt(lead, audit, brief),
    schema: CONTENT_SCHEMA,
  });
  if (contentResult.warning) warnings.push(contentResult.warning);
  const content = contentResult.data ?? templateContent(lead, audit);

  const generator: Generator =
    contentResult.data ? contentResult.generator : "template";

  const cleanBrief = scrubCopy(brief);
  const cleanContent = scrubCopy(content);

  const html = renderSite(lead, cleanBrief, cleanContent);
  const previewId = randomUUID();
  savePreview(previewId, html);

  return NextResponse.json({
    build: {
      leadId: lead.id,
      brief: cleanBrief,
      content: cleanContent,
      html,
      previewId,
      generatedAt: new Date().toISOString(),
    },
    generator,
    warning: warnings.length ? warnings.join(" ") : null,
  });
}

function briefPrompt(lead: Lead, audit: Audit): string {
  return `Brief the landing page for this business.

Business: ${lead.name}
Category: ${lead.category}
Address: ${lead.address}
Google rating: ${lead.rating ?? "unrated"} from ${lead.reviewCount} reviews
Current web presence: ${audit.webPresence}
Revenue estimated lost to the digital gap: ${formatINR(audit.revenueLostPerMonth)} per month

What customers say in their reviews:
${reviewDigest(lead)}

Aesthetic families to choose from:
${aestheticMenu()}

Available palettes: ${PALETTE_NAMES.join(", ")}.`;
}

function contentPrompt(lead: Lead, audit: Audit, brief: DesignBrief): string {
  return `Write the page copy to this brief.

DESIGN BRIEF
${brief.designRead}
Aesthetic family: ${brief.aesthetic}
Vibe: ${brief.vibe}
Hero angle: ${brief.heroAngle}
Sections: ${brief.sectionPlan.join(" / ")}
Copy rules: ${brief.copyGuidelines.join(" ")}

BUSINESS
Name: ${lead.name}
Category: ${lead.category}
Address: ${lead.address}
Phone: ${lead.phone ?? "not listed"}
Google rating: ${lead.rating ?? "unrated"} from ${lead.reviewCount} reviews
Missing today: ${audit.gaps.map((g) => g.label).join("; ") || "nothing material"}

WHAT REVIEWERS ACTUALLY PRAISE
${reviewDigest(lead)}

Pull the specifics from those reviews into the services and the FAQ. If reviewers keep mentioning the same thing, that is your hero angle.`;
}

function reviewDigest(lead: Lead): string {
  if (!lead.reviews.length) return "(no review text available)";
  return lead.reviews
    .slice(0, 5)
    .map((r) => `- ${r.rating}/5 by ${r.author}: "${r.text.slice(0, 260)}"`)
    .join("\n");
}
