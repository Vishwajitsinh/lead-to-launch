import { resolveAesthetic } from "./aesthetics";
import { formatINR } from "./scoring";
import type {
  Audit,
  DesignBrief,
  FollowUp,
  Lead,
  OutreachMessage,
  PaletteName,
  SiteContent,
} from "./types";

/**
 * Deterministic output used when no model is reachable. It keeps every step of
 * the workflow walkable offline; the wording is generic where a model would be
 * specific to the business.
 */

/** Palette by trade, so the offline path still ships something coherent. */
const PALETTE_BY_TRADE: Array<[RegExp, PaletteName]> = [
  [/dent|clinic|doctor|hospital|physio|lab|diagnost/i, "cobalt"],
  [/salon|spa|beauty|parlour|parlor|nail|makeup/i, "rose"],
  [/plumb|electric|carpent|repair|garage|mechanic|hardware/i, "terracotta"],
  [/gym|fitness|yoga|nutrition|organic|gardening|nursery/i, "forest"],
  [/cafe|restaurant|bakery|caterer|food|kitchen/i, "olive"],
];

function paletteFor(category: string): PaletteName {
  for (const [pattern, palette] of PALETTE_BY_TRADE) {
    if (pattern.test(category)) return palette;
  }
  return "graphite";
}

export function templateBrief(lead: Lead): DesignBrief {
  const locality = lead.address.split(",").map((p) => p.trim())[0] ?? "the area";
  const palette = paletteFor(lead.category);

  return {
    designRead: `Reading this as: local service landing page for a phone-first customer near ${locality}, with a trust-first language.`,
    aesthetic: resolveAesthetic(undefined, lead.category),
    palette,
    vibe: "Calm, high contrast, photography-led. Nothing decorative competes with the booking button.",
    heroAngle: `Lead with the rating and the speed of booking. ${lead.reviewCount} reviews is the strongest asset this business has.`,
    sectionPlan: [
      "Hero: rating plus one-tap WhatsApp booking",
      "Proof strip: rating, review count, availability",
      "Services grid: what a customer can book today",
      "Reviews: real Google reviews in a bento grid",
      "Before you book: the questions that stall a booking",
      "Visit: address, landmark, directions",
    ],
    copyGuidelines: [
      "Cite the real rating and review count. Invent nothing.",
      "Write for a customer deciding between this business and the next Maps listing.",
      "Every section ends somewhere the reader can act.",
      "No filler verbs and no marketing abstractions.",
    ],
    builderPrompt: `Build a single-page site for ${lead.name}, a ${lead.category.toLowerCase()} near ${locality}. Audience: a phone-first local customer choosing between Maps listings. Palette: ${palette}. Lead with the ${lead.rating ?? "strong"} star rating from ${lead.reviewCount} reviews and make WhatsApp booking the only primary action. Sections: hero, proof strip, services grid, real reviews in a bento grid, a short FAQ, and directions. Avoid decoration, invented statistics, and marketing abstractions.`,
  };
}

export function templateContent(lead: Lead, audit: Audit): SiteContent {
  const locality = lead.address.split(",").map((p) => p.trim())[0] ?? "your area";
  const rating = lead.rating ? `${lead.rating}` : "top";
  const trade = lead.category.toLowerCase();

  return {
    hero: {
      headline: `${lead.category} in ${locality}, booked on WhatsApp`,
      subheadline: `Rated ${rating} by ${lead.reviewCount} customers on Google. Send one message and we confirm your slot today.`,
      primaryCta: "Book on WhatsApp",
      secondaryCta: "Call now",
    },
    stats: [
      { value: "Same day", label: "Appointments most days" },
      { value: "No advance", label: "Pay after your visit" },
      { value: locality, label: "Where we are" },
    ],
    services: [
      {
        title: "Book in one message",
        body: `Send a WhatsApp message with what you need. We reply with the next open slot, no forms.`,
      },
      {
        title: "Walk-ins welcome",
        body: `Turn up and we will fit you in where we can. Message first if you want a confirmed time.`,
      },
      {
        title: "Clear pricing",
        body: `You hear the cost before anything starts. No surprises when you settle up.`,
      },
      {
        title: "The regulars",
        body: `Most of our work comes from people who came once and came back. That is the whole business.`,
      },
    ],
    highlight: {
      title: "What you can book today",
      body: `Everything a ${trade} in ${locality} should handle, run by the same team locals have used for years.`,
    },
    reviewsHeading: `What ${lead.reviewCount} customers said`,
    faq: [
      {
        question: "How do I book?",
        answer: "Send a WhatsApp message or call. We reply with the next available slot.",
      },
      {
        question: "Do you take walk-ins?",
        answer: "Yes, where there is space. Messaging first gets you a confirmed time.",
      },
      {
        question: "How much will it cost?",
        answer: "You get the price before any work starts, and it does not change afterwards.",
      },
      ...(audit.hasBooking
        ? []
        : [
            {
              question: "Can I get an appointment today?",
              answer: "Often yes. Message us and we will tell you honestly what is free.",
            },
          ]),
    ],
    visit: {
      heading: "Finding us",
      body: `We are in ${locality}. Tap directions and Maps will take you to the door.`,
    },
    whatsappMessage: `Hi ${lead.name}, I would like to book an appointment.`,
  };
}

export function templateOutreach(
  lead: Lead,
  audit: Audit,
  demoUrl: string,
  hinglish: boolean,
): { messages: OutreachMessage[]; sequence: FollowUp[] } {
  const rating = lead.rating ? `${lead.rating} star` : "great";
  const lost = formatINR(audit.revenueLostPerMonth);

  const whatsapp = hinglish
    ? `Namaste ${lead.name} team! 👋 Aapki Google par ${rating} rating hai aur ${lead.reviewCount} reviews, customers aapko pasand karte hain. Par website na hone ki wajah se har mahine jo log online search karte hain, woh competitor ke paas chale jaate hain, roughly ${lost}/month ka nuksaan.\n\nMaine aapke liye ek demo site bana di hai, free me dekh lijiye: ${demoUrl}\n\n2 minute baat karein?`
    : `Hi ${lead.name} team! 👋 You have a ${rating} rating with ${lead.reviewCount} reviews, so customers clearly trust you. But with no proper website, the people searching for you online end up at a competitor instead. That is roughly ${lost}/month walking away.\n\nI built you a demo site, free to look at: ${demoUrl}\n\nWorth a 2-minute call?`;

  const email = hinglish
    ? `Hi ${lead.name} team,\n\nAapki Google rating ${rating} hai with ${lead.reviewCount} reviews. Lekin online koi aapko dhoondhta hai to website nahi milti, aur woh customer competitor ke paas chala jaata hai.\n\nEstimate: ~${lost}/month ka business online leak ho raha hai.\n\nMaine demo bana diya hai: ${demoUrl}\nWhatsApp booking, mobile-first, 30 second me load.\n\nAgar sahi lage to reply kar dijiye, live karne me 48 hours lagenge.\n\nBest,\n[Your name]`
    : `Hi ${lead.name} team,\n\nYou have a ${rating} rating with ${lead.reviewCount} reviews, which is hard-earned trust. The problem is what happens when someone searches for you online and finds no website: they go to a competitor instead.\n\nRough estimate: ~${lost}/month of business leaking away.\n\nI built you a demo: ${demoUrl}\nWhatsApp booking, mobile-first, loads in under a second.\n\nIf it looks right, reply and I can have it live in 48 hours.\n\nBest,\n[Your name]`;

  const instagram = hinglish
    ? `Hey! Aapka page dekha 👀 ${rating} rating with ${lead.reviewCount} reviews, solid. Ek demo website bana di hai aapke liye: ${demoUrl}, dekh ke batayiye kaisi lagi!`
    : `Hey! Just came across your page 👀 ${rating} rating with ${lead.reviewCount} reviews, impressive. I built you a demo website: ${demoUrl}, let me know what you think!`;

  const messages: OutreachMessage[] = [
    { channel: "whatsapp", body: whatsapp },
    {
      channel: "email",
      subject: `${lead.name}, a demo site you can keep looking at`,
      body: email,
    },
    { channel: "instagram", body: instagram },
  ];

  const sequence: FollowUp[] = [
    { day: 1, channel: "whatsapp", intent: "Open with the gap and the free demo", body: whatsapp },
    { day: 2, channel: "email", intent: "Same pitch in a channel they check differently", body: email },
    {
      day: 3,
      channel: "whatsapp",
      intent: "Social proof nudge",
      body: hinglish
        ? `Ek update: demo site abhi bhi live hai, ${demoUrl}. Aapke area ke 2 aur businesses ne isi hafte apni site live ki hai. Aap bhi dekh lijiye?`
        : `Quick nudge, the demo is still up: ${demoUrl}. Two other businesses in your area went live this week. Want a look?`,
    },
    { day: 4, channel: "instagram", intent: "Low-pressure touch on a third channel", body: instagram },
    {
      day: 5,
      channel: "whatsapp",
      intent: "Polite close, leave the door open",
      body: hinglish
        ? `Koi baat nahi agar abhi timing sahi nahi hai 🙏 Demo link aapke paas rahega: ${demoUrl}. Jab bhi ready ho, message kar dijiye.`
        : `No problem if the timing is not right 🙏 The demo link is yours to keep: ${demoUrl}. Message me whenever you are ready.`,
    },
  ];

  return { messages, sequence };
}
