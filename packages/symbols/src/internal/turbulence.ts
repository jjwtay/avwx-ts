/** Turbulence: a peak, on a line from moderate, and with a second peak from severe. */
import type { Glyph } from "./glyph.js";

const PEAK = "M10 24 16 13 22 24";
const PEAK_ON_LINE = "M4 24H10L16 13 22 24H28";
const SECOND_PEAK = "M10 15 16 4 22 15";
/** Closes the peak: more than the intensity without it, and less than the next. */
const CLOSED = "M10 24H22";
const EXTREME = {
  color: "extreme",
  lines: `${PEAK_ON_LINE}${CLOSED}${SECOND_PEAK}`,
  filled: `${PEAK}Z`,
} as const;

/** Those that AWC documents, from the weakest to the strongest. */
export const TURBULENCE: ReadonlyMap<string, Glyph> = new Map<string, Glyph>([
  [
    "NEG",
    {
      id: "TUR-NEG",
      label: "no turbulence",
      color: "none",
      lines: "M9 16a7 7 0 1 0 14 0a7 7 0 1 0 -14 0M8 8 24 24",
    },
  ],
  [
    "SMTH-LGT",
    {
      id: "TUR-SMTH-LGT",
      label: "smooth to light turbulence",
      color: "light",
      lines: "M4 17H9M13.5 17H18.5M23 17H28",
    },
  ],
  ["LGT", { id: "TUR-LGT", label: "light turbulence", color: "light", lines: PEAK }],
  [
    "LGT-MOD",
    {
      id: "TUR-LGT-MOD",
      label: "light to moderate turbulence",
      color: "moderate",
      lines: `${PEAK_ON_LINE}${CLOSED}`,
    },
  ],
  ["MOD", { id: "TUR-MOD", label: "moderate turbulence", color: "moderate", lines: PEAK_ON_LINE }],
  [
    "MOD-SEV",
    {
      id: "TUR-MOD-SEV",
      label: "moderate to severe turbulence",
      color: "severe",
      lines: `${PEAK_ON_LINE}${CLOSED}${SECOND_PEAK}`,
    },
  ],
  [
    "SEV",
    {
      id: "TUR-SEV",
      label: "severe turbulence",
      color: "severe",
      lines: `${PEAK_ON_LINE}${SECOND_PEAK}`,
    },
  ],
  ["MOD-EXTM", { id: "TUR-MOD-EXTM", label: "moderate to extreme turbulence", ...EXTREME }],
  ["SEV-EXTM", { id: "TUR-SEV-EXTM", label: "severe to extreme turbulence", ...EXTREME }],
  ["EXTM", { id: "TUR-EXTM", label: "extreme turbulence", ...EXTREME }],
]);

export const UNKNOWN_TURBULENCE: Glyph = {
  id: "TUR",
  label: "turbulence of unknown intensity",
  color: "unknown",
  lines: PEAK,
  isDashed: true,
};

export const WIND_SHEAR: Glyph = {
  id: "LLWS",
  label: "low-level wind shear",
  color: "severe",
  lines: "M4 13C7 7 13 7 16 13S25 19 28 13M4 20C7 14 13 14 16 20S25 26 28 20",
};
