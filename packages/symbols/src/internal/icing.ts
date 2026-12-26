/** Icing: a bowl, with one line when it is light, two when it is moderate, and three when severe. */
import type { Glyph } from "./glyph.js";

const BOWL = "M7 5V14Q16 24 25 14V5";
const NONE = "M9 16a7 7 0 1 0 14 0a7 7 0 1 0 -14 0M8 24 24 8";
const SEVERE = `${BOWL}M11.5 11V28M16 11V28M20.5 11V28`;

/** Those that AWC documents, from the weakest to the strongest. In between, the lines are short. */
export const ICING: ReadonlyMap<string, Glyph> = new Map<string, Glyph>([
  // AWC adds it when an aircraft seems to be clear of clouds. The pilot has not said it.
  ["NEGclr", { id: "ICE-NEG-CLR", label: "no icing, inferred", color: "inferred", lines: NONE }],
  ["NEG", { id: "ICE-NEG", label: "no icing", color: "none", lines: NONE }],
  ["TRC", { id: "ICE-TRC", label: "trace icing", color: "light", lines: BOWL }],
  [
    "TRC-LGT",
    {
      id: "ICE-TRC-LGT",
      label: "trace to light icing",
      color: "light",
      lines: `${BOWL}M16 11V19`,
    },
  ],
  ["LGT", { id: "ICE-LGT", label: "light icing", color: "light", lines: `${BOWL}M16 11V28` }],
  [
    "LGT-MOD",
    {
      id: "ICE-LGT-MOD",
      label: "light to moderate icing",
      color: "moderate",
      lines: `${BOWL}M13 11V18M19 11V18`,
    },
  ],
  [
    "MOD",
    {
      id: "ICE-MOD",
      label: "moderate icing",
      color: "moderate",
      lines: `${BOWL}M13 11V28M19 11V28`,
    },
  ],
  [
    "MOD-SEV",
    {
      id: "ICE-MOD-SEV",
      label: "moderate to severe icing",
      color: "severe",
      lines: `${BOWL}M11.5 11V17.5M16 11V19M20.5 11V17.5`,
    },
  ],
  ["HVY", { id: "ICE-HVY", label: "heavy icing", color: "severe", lines: SEVERE }],
  ["SEV", { id: "ICE-SEV", label: "severe icing", color: "severe", lines: SEVERE }],
]);

export const UNKNOWN_ICING: Glyph = {
  id: "ICE",
  label: "icing of unknown intensity",
  color: "unknown",
  lines: BOWL,
  isDashed: true,
};
