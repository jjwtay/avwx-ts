/** The hazards of SIGMETs and G-AIRMETs, by their codes. */
import type { AreaColors } from "../types.js";

export interface Hazard {
  readonly color: keyof AreaColors;
  /** In English. */
  readonly label: string;
  /** For the map, when it is not the code. */
  readonly text?: string;
  /** Whether the qualifier is a name, and not how strong the hazard is. */
  readonly isNamed?: true;
}

export const HAZARDS: ReadonlyMap<string | undefined, Hazard> = new Map<string, Hazard>([
  ["TS", { color: "thunderstorm", label: "thunderstorms" }],
  // Of the United States. The schema of AWC does not have it.
  ["CONV", { color: "thunderstorm", label: "convective" }],
  ["CONVECTIVE", { color: "thunderstorm", label: "convective", text: "CONV" }],
  ["TSGR", { color: "thunderstorm", label: "thunderstorms with hail" }],
  ["TURB", { color: "turbulence", label: "turbulence" }],
  ["TURB-HI", { color: "turbulence", label: "turbulence", text: "TURB" }],
  ["TURB-LO", { color: "turbulence", label: "turbulence", text: "TURB" }],
  ["MTW", { color: "turbulence", label: "mountain waves" }],
  ["ICE", { color: "icing", label: "icing" }],
  ["FZLVL", { color: "freezingLevel", label: "freezing level" }],
  ["M_FZLVL", { color: "freezingLevel", label: "several freezing levels", text: "FZLVL" }],
  ["IFR", { color: "ifr", label: "low ceiling or visibility" }],
  ["MT_OBSC", { color: "mountainObscuration", label: "mountains hidden", text: "MTN OBSC" }],
  ["LLWS", { color: "windShear", label: "low-level wind shear" }],
  ["SFC_WND", { color: "surfaceWind", label: "strong surface wind", text: "SFC WND" }],
  ["VA", { color: "ash", label: "volcanic ash", isNamed: true }],
  ["RDOACT CLD", { color: "ash", label: "radioactive cloud", isNamed: true }],
  ["TC", { color: "cyclone", label: "tropical cyclone", isNamed: true }],
  ["DS", { color: "dust", label: "duststorm" }],
  ["SS", { color: "dust", label: "sandstorm" }],
]);

/** Near to those of the Aviation Weather Center, and dark enough for thin lines. */
export const AREA_COLORS: AreaColors = {
  thunderstorm: "#b91c1c",
  turbulence: "#c2410c",
  icing: "#1d4ed8",
  freezingLevel: "#4f7fd9",
  ifr: "#7e22ce",
  mountainObscuration: "#c026d3",
  windShear: "#881337",
  surfaceWind: "#92620a",
  ash: "#3f3f46",
  cyclone: "#be123c",
  dust: "#78540f",
  unknown: "#525252",
};

const WORDS: ReadonlyMap<string, string> = new Map([
  ["SEV", "severe"],
  ["MOD", "moderate"],
  ["HVY", "heavy"],
  ["EMBD", "embedded"],
  ["FRQ", "frequent"],
  ["OBSC", "hidden"],
  ["SQL", "squall line of"],
  ["OCNL", "occasional"],
  ["ISOL", "isolated"],
  ["LGT", "light"],
  ["EXTM", "extreme"],
]);

/** `qualifier` in English. A word that is not known stays as it is. */
export const qualifierLabel = (qualifier: string): string =>
  qualifier
    .split(/\s+/)
    .map((word) => WORDS.get(word) ?? word)
    .join(" ");
