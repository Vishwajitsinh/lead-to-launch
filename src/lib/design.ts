import type { PaletteName } from "./types";

/**
 * Palette families the generator may choose from.
 *
 * Deliberately excludes the two directions an LLM reaches for by default:
 * AI-violet-on-dark, and the warm beige + brass + espresso "artisan" family.
 * Each entry ships a light and a dark ramp so a generated page is theme-aware
 * without the model having to reason about contrast.
 */
export interface Palette {
  /** Page background. */
  bg: string;
  /** Slightly raised band used to separate sections without a border. */
  band: string;
  /** Card and tile surface. */
  surface: string;
  line: string;
  fg: string;
  muted: string;
  accent: string;
  accentFg: string;
  /** Tinted wash used on one or two bento cells for visual variation. */
  wash: string;
}

export const PALETTES: Record<PaletteName, { light: Palette; dark: Palette }> = {
  forest: {
    light: {
      bg: "#f7f9f7", band: "#eef2ee", surface: "#ffffff", line: "#dde5de",
      fg: "#111a15", muted: "#4d5c54", accent: "#1f6f4a", accentFg: "#ffffff",
      wash: "linear-gradient(155deg,#1f6f4a 0%,#0f3d2a 100%)",
    },
    dark: {
      bg: "#0a100d", band: "#0e1613", surface: "#121b17", line: "#1f2c26",
      fg: "#eef3f0", muted: "#93a59b", accent: "#3ea77a", accentFg: "#05130d",
      wash: "linear-gradient(155deg,#1f6f4a 0%,#082016 100%)",
    },
  },
  cobalt: {
    light: {
      bg: "#f7f8fb", band: "#eef1f7", surface: "#ffffff", line: "#dde2ed",
      fg: "#0d1220", muted: "#4d566b", accent: "#1f5fd0", accentFg: "#ffffff",
      wash: "linear-gradient(155deg,#1f5fd0 0%,#10306e 100%)",
    },
    dark: {
      bg: "#080a11", band: "#0c1018", surface: "#10151f", line: "#1c2331",
      fg: "#eef1f7", muted: "#939cb0", accent: "#5b8ef0", accentFg: "#050b18",
      wash: "linear-gradient(155deg,#1f5fd0 0%,#0a1730 100%)",
    },
  },
  terracotta: {
    light: {
      bg: "#f8f8f9", band: "#eff0f2", surface: "#ffffff", line: "#e0e2e6",
      fg: "#15171c", muted: "#565b66", accent: "#b4502f", accentFg: "#ffffff",
      wash: "linear-gradient(155deg,#b4502f 0%,#5d2415 100%)",
    },
    dark: {
      bg: "#0b0c0f", band: "#101216", surface: "#14171c", line: "#212530",
      fg: "#f0f1f4", muted: "#979dab", accent: "#e07a52", accentFg: "#1a0b06",
      wash: "linear-gradient(155deg,#b4502f 0%,#2a1009 100%)",
    },
  },
  olive: {
    light: {
      bg: "#f8f8f5", band: "#eff0ea", surface: "#ffffff", line: "#e0e2d8",
      fg: "#16180f", muted: "#575b4a", accent: "#5f6b2e", accentFg: "#ffffff",
      wash: "linear-gradient(155deg,#5f6b2e 0%,#2c3213 100%)",
    },
    dark: {
      bg: "#0b0c08", band: "#10120c", surface: "#141710", line: "#22261a",
      fg: "#f1f2ec", muted: "#9aa08a", accent: "#93a544", accentFg: "#0d1006",
      wash: "linear-gradient(155deg,#5f6b2e 0%,#171a0a 100%)",
    },
  },
  rose: {
    light: {
      bg: "#faf8f9", band: "#f2eef0", surface: "#ffffff", line: "#e6dee2",
      fg: "#1a1216", muted: "#5f515a", accent: "#a3325a", accentFg: "#ffffff",
      wash: "linear-gradient(155deg,#a3325a 0%,#4d1329 100%)",
    },
    dark: {
      bg: "#0d0a0c", band: "#120e11", surface: "#171214", line: "#261d22",
      fg: "#f4eff1", muted: "#a5939c", accent: "#e0648d", accentFg: "#1a0710",
      wash: "linear-gradient(155deg,#a3325a 0%,#2b0a17 100%)",
    },
  },
  graphite: {
    light: {
      bg: "#fafafa", band: "#f1f1f2", surface: "#ffffff", line: "#e3e3e5",
      fg: "#131316", muted: "#55555d", accent: "#0f766e", accentFg: "#ffffff",
      wash: "linear-gradient(155deg,#0f766e 0%,#0a3b37 100%)",
    },
    dark: {
      bg: "#0a0a0b", band: "#0f0f11", surface: "#141416", line: "#232326",
      fg: "#f2f2f3", muted: "#9a9aa2", accent: "#2dd4bf", accentFg: "#04201d",
      wash: "linear-gradient(155deg,#0f766e 0%,#08201f 100%)",
    },
  },
};

export const PALETTE_NAMES = Object.keys(PALETTES) as PaletteName[];

export function resolvePalette(name: string | undefined): PaletteName {
  return PALETTE_NAMES.includes(name as PaletteName)
    ? (name as PaletteName)
    : "graphite";
}

// Photography lives in ./photos — trade-matched and visually verified, rather
// than seeded at random.
