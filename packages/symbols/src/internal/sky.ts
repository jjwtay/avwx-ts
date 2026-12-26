import type { StationWeather } from "../types.js";
import type { Drawing } from "./marks.js";

/** The sky in the circle of a station: how much of it is covered. */
export interface SkyCover extends Drawing {
  readonly label: string;
}

const RADIUS = 6.5;
/** The circle around 0, 0. */
export const CIRCLE = `M${-RADIUS} 0a${RADIUS} ${RADIUS} 0 1 0 ${2 * RADIUS} 0a${RADIUS} ${RADIUS} 0 1 0 ${-2 * RADIUS} 0Z`;

const CLEAR: SkyCover = { label: "clear" };
const HIDDEN: SkyCover = { label: "sky hidden", lines: "M-4.6 -4.6 4.6 4.6M4.6 -4.6 -4.6 4.6" };
/** An M, for missing. */
const NOT_KNOWN: SkyCover = { label: "sky not known", lines: "M-3 3V-3L0 1 3 -3V3" };

/** From the least to the most. */
const COVERS: ReadonlyMap<string, SkyCover> = new Map([
  ...["SKC", "CLR", "CAVOK", "NSC", "NCD"].map((code): [string, SkyCover] => [code, CLEAR]),
  ["FEW", { label: "few clouds", lines: `M0 ${-RADIUS}V${RADIUS}` }],
  [
    "SCT",
    { label: "scattered clouds", filled: `M0 0V${-RADIUS}A${RADIUS} ${RADIUS} 0 0 1 ${RADIUS} 0Z` },
  ],
  [
    "BKN",
    { label: "broken clouds", filled: `M0 0V${-RADIUS}A${RADIUS} ${RADIUS} 0 1 1 ${-RADIUS} 0Z` },
  ],
  ["OVC", { label: "overcast", filled: CIRCLE }],
  ["OVX", HIDDEN],
]);

/** The most that a layer covers. */
export function skyCover({ clouds = [], verticalVisibilityFt }: StationWeather): SkyCover {
  const codes = new Set(clouds.map(({ cover }) => cover));
  const [, most] = [...COVERS].findLast(([code]) => codes.has(code)) ?? [];
  return verticalVisibilityFt === undefined ? (most ?? NOT_KNOWN) : HIDDEN;
}
