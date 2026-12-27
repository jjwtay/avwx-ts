/** The symbols of the sheet of notations, on a grid of 32 by 32. */
import type { Drawing } from "./marks.js";
import { TURBULENCE } from "./turbulence.js";

/** The point at the foot of a volcano, which lies on the place. */
export const VOLCANO_FOOT = [16, 28] as const;

/** A third of the sign for radiation, around `degrees` clockwise from the right. */
function blade(degrees: number): string {
  const at = (radius: number, turned: number): string => {
    const angle = ((degrees + turned) * Math.PI) / 180;
    const [x, y] = [16 + radius * Math.cos(angle), 16 + radius * Math.sin(angle)];
    return `${x.toFixed(2)} ${y.toFixed(2)}`;
  };
  return `M${at(3, -30)}L${at(10, -30)}A10 10 0 0 1 ${at(10, 30)}L${at(3, 30)}A3 3 0 0 0 ${at(3, -30)}Z`;
}

const SAND: Drawing = {
  lines:
    "M21 8C19 3.5 11 4.5 11 10C11 16 21 16 21 22C21 27.5 13 28.5 11 24M5 16H27M23.5 12.5 27 16 23.5 19.5",
};

const GLYPHS: ReadonlyMap<string | undefined, Drawing> = new Map<string, Drawing>([
  [
    "TC",
    {
      lines:
        "M10.5 16a5.5 5.5 0 1 0 11 0a5.5 5.5 0 1 0 -11 0M10.5 16C10.5 9.5 14 5 20.5 3M21.5 16C21.5 22.5 18 27 11.5 29",
    },
  ],
  [
    "VOLCANO",
    {
      lines: "M11.5 28H5.5L11 13.5H21L26.5 28H20.5M16 9.5V3M11.5 9.5 8 5M20.5 9.5 24 5",
      filled: "M14 28a2 2 0 1 0 4 0a2 2 0 1 0 -4 0Z",
    },
  ],
  [
    "RDOACT CLD",
    {
      lines: "M3.5 16a12.5 12.5 0 1 0 25 0a12.5 12.5 0 1 0 -25 0",
      filled: `${[90, 210, 330].map(blade).join("")}M14.5 16a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0 -3 0Z`,
    },
  ],
  ["SS", SAND],
  ["DS", SAND],
  ["MTW", { lines: "M5 16C9 7 23 7 27 16C23 25 9 25 5 16Z" }],
  [
    "MT_OBSC",
    {
      lines: "M5 27 10.5 5 16 27 21.5 5 27 27",
      filled: "M10.5 5 7.75 16H13.25ZM21.5 5 18.75 16H24.25Z",
    },
  ],
]);

/** The bowl of the sheet is rounder than that of PIREPs, and its lines cross it. */
const BOWL = "M4 6C5 14 10 19 16 19C22 19 27 14 28 6";
const ICING: ReadonlyMap<string, Drawing> = new Map([
  ["MOD", { lines: `${BOWL}M14 11V27M18 11V27` }],
  ["SEV", { lines: `${BOWL}M12 11V27M16 11V27M20 11V27` }],
]);

const BY_INTENSITY: ReadonlyMap<string | undefined, ReadonlyMap<string, Drawing>> = new Map([
  ["TURB", TURBULENCE],
  ["TURB-HI", TURBULENCE],
  ["TURB-LO", TURBULENCE],
  ["ICE", ICING],
]);

/** The strongest word of `qualifier` that the sheet has a symbol for. It has none above severe. */
function intensityOf(qualifier: string): "SEV" | "MOD" | undefined {
  const words = new Set(qualifier.split(/\s+/));
  if (words.has("SEV") || words.has("EXTM")) {
    return "SEV";
  }
  return words.has("MOD") ? "MOD" : undefined;
}

/** The symbol of a hazard, or `undefined` when the sheet has none. */
export function chartGlyph(code: string | undefined, qualifier = ""): Drawing | undefined {
  const byIntensity = BY_INTENSITY.get(code);
  return byIntensity === undefined
    ? GLYPHS.get(code)
    : byIntensity.get(intensityOf(qualifier) ?? "");
}
