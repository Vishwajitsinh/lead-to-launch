/**
 * Trade-matched photography for generated sites.
 *
 * Every ID below was fetched and visually checked before being added: a random
 * seed service returns a beach photo for a dental clinic, which is the single
 * fastest way to make a generated page look fake. Each entry is a real
 * Unsplash CDN image, served without an API key.
 *
 * Adding a trade means fetching the candidate and looking at it first. Do not
 * guess IDs.
 */
const PHOTOS: Array<{ match: RegExp; ids: string[] }> = [
  {
    // Dental surgery, clinic interior, x-ray review.
    match: /dent|ortho|smile|implant/i,
    ids: [
      "photo-1629909613654-28e377c37b09",
      "photo-1606811841689-23dfddce3e95",
      "photo-1588776814546-1ffcf47267a5",
    ],
  },
  {
    // Lab bench and diagnostics.
    match: /clinic|doctor|hospital|physio|lab|diagnost|patholog|scan/i,
    ids: ["photo-1581091226825-a6a2a5aee158", "photo-1629909613654-28e377c37b09"],
  },
  {
    match: /plumb|pipe|water|sanitary|borewell/i,
    ids: ["photo-1607472586893-edb57bdc0e39"],
  },
  {
    match: /electric|wiring|inverter|solar/i,
    ids: ["photo-1621905251189-08b45d6a269e"],
  },
  {
    match: /garage|mechanic|car|auto|bike|service centre|service center/i,
    ids: ["photo-1487754180451-c456f719a1fc"],
  },
  {
    match: /gym|fitness|yoga|pilates|crossfit|trainer/i,
    ids: ["photo-1571019613454-1cb2f99b2d8b"],
  },
  {
    match: /salon|spa|parlour|parlor|barber|beauty|nail|hair/i,
    ids: ["photo-1560066984-138dadb4c035"],
  },
  {
    match: /cafe|coffee|tea|juice/i,
    ids: ["photo-1554118811-1e0d58224f24"],
  },
  {
    match: /restaurant|dhaba|dining|kitchen|caterer/i,
    ids: ["photo-1517248135467-4c7edcad34c4"],
  },
  {
    match: /bakery|cake|patisserie|confection/i,
    ids: ["photo-1509440159596-0249088772ff"],
  },
  {
    match: /clean|housekeep|pest|sanitis|sanitiz|maid/i,
    ids: ["photo-1581578731548-c64695cc6952"],
  },
  {
    match: /laundry|dry clean|iron/i,
    ids: ["photo-1545173168-9f1947eebb7f"],
  },
  {
    match: /tutor|coaching|academy|school|classes|institute|library/i,
    ids: ["photo-1497633762265-9d179a990aa6"],
  },
  {
    match: /photograph|studio|film|video|wedding/i,
    ids: ["photo-1452587925148-ce544e77e70d"],
  },
  {
    match: /real estate|property|interior|architect|builder|construction/i,
    ids: ["photo-1600585154340-be6161a56a0c"],
  },
  {
    match: /pet|vet|dog|cat|grooming/i,
    ids: ["photo-1548199973-03cce0bbc87b"],
  },
  {
    match: /lawyer|advocate|account|consult|agency|office|financ|insur/i,
    ids: ["photo-1521737604893-d14cc237f11d"],
  },
];

/** Used when the trade has no match. A building beats an irrelevant photo. */
const FALLBACK = ["photo-1487958449943-2429e8be8625"];

function idsFor(category: string): string[] {
  for (const entry of PHOTOS) {
    if (entry.match.test(category)) return entry.ids;
  }
  return FALLBACK;
}

/**
 * A trade-appropriate photo URL, cropped to the requested box.
 *
 * `slot` picks between the images a trade has, so the hero and the in-grid
 * photo are not the same shot. Deterministic: the same business always gets
 * the same imagery across regenerations.
 */
export function tradePhoto(
  category: string,
  slot: number,
  w: number,
  h: number,
): string {
  const ids = idsFor(category);
  const id = ids[slot % ids.length];
  return `https://images.unsplash.com/${id}?w=${w}&h=${h}&fit=crop&auto=format&q=70`;
}

export function hasTradePhotos(category: string): boolean {
  return idsFor(category) !== FALLBACK;
}
