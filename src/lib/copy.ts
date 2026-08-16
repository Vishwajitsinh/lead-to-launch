/**
 * Deterministic guard over model-written copy.
 *
 * Every model reaches for the em dash, and it is the single loudest tell that
 * a page was machine-written. Rather than hoping the prompt holds, every string
 * that reaches the page is rewritten here: em and en dashes become sentence
 * punctuation, and the leftover typographic debris is normalised.
 */
export function scrubCopy<T>(value: T): T {
  if (typeof value === "string") return scrubString(value) as unknown as T;
  if (Array.isArray(value)) return value.map((v) => scrubCopy(v)) as unknown as T;
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [key, v] of Object.entries(value)) out[key] = scrubCopy(v);
    return out as T;
  }
  return value;
}

function scrubString(text: string): string {
  return (
    text
      // " word — word " reads as a pause: a comma carries it without the tell.
      .replace(/\s+[—–]\s+/g, ", ")
      // "word—word" is a range or a compound: a plain hyphen is correct.
      .replace(/[—–]/g, "-")
      .replace(/…/g, "...")
      // Collapse the double punctuation the first rule can produce.
      .replace(/,\s*,/g, ",")
      .replace(/\s+([.,!?])/g, "$1")
      .replace(/[ \t]{2,}/g, " ")
      .trim()
  );
}
