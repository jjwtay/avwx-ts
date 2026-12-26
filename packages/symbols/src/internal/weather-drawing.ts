/**
 * Draws weather by the symbols of WMO for present weather, code table 4677. The numbers of the table
 * are in the comments.
 */
import {
  type Drawing,
  drizzle,
  hail,
  joined,
  type Mark,
  type Place,
  rain,
  smallHail,
  snow,
} from "./marks.js";
import type { WeatherCode } from "./weather-code.js";

const MARKS: ReadonlyMap<string, Mark> = new Map([
  ["GR", hail],
  ["GS", smallHail],
  ["RA", rain],
  ["SN", snow],
  ["DZ", drizzle],
]);

/** Two marks are light, three moderate and four heavy: 51 to 55, 61 to 65 and 71 to 75. */
const PLACES: Readonly<Record<WeatherCode["intensity"], readonly Place[]>> = {
  "-": [
    [4.5, 8],
    [11.5, 8],
  ],
  "": [
    [8, 4.7],
    [4.5, 11],
    [11.5, 11],
  ],
  "+": [
    [8, 3],
    [3.4, 8],
    [12.6, 8],
    [8, 13],
  ],
};

const FOG = "M2 4H14M2 8H14M2 12H14";
const DUST = "M11.5 4.5A3.2 3.2 0 1 0 8 8A3.2 3.2 0 1 1 4.5 11.5";
const UNKNOWN = "M5 5A3 3 0 1 1 9.5 7.6Q8 8.6 8 10.5M8 13.7V13.8";
const THUNDER = "M3 14V2.5H12.5L7.5 8.5 12.5 14M12.5 10.8V14H9.3";
const THUNDER_BELOW = "M4 15V6.5H11.5L7.5 10.5 11.5 15M11.5 12.4V15H8.9";
const HEAVY_THUNDER_BELOW = "M4 15V6.5H11.5L8 9 11.5 11 8 15M8 12.4V15H10.4";

/** What is drawn in one way, whatever its intensity. */
const FIXED: ReadonlyMap<string, Drawing> = new Map([
  ["FU", { lines: "M4 15V3Q5.5 0.5 7 3T10 3T13 3" }], // 04
  ["VA", { lines: "M4 15V3Q5.5 0.5 7 3T10 3T13 3" }], // 04
  ["HZ", { lines: "M8 8C6 5 1.5 5 1.5 8S6 11 8 8S14.5 5 14.5 8S10 11 8 8" }], // 05
  ["DU", { lines: DUST }], // 06
  ["SA", { lines: DUST }], // 06
  ["BLDU", { lines: `${DUST}M8 0.8V15.2` }], // 07
  ["BLSA", { lines: `${DUST}M8 0.8V15.2` }], // 07
  ["DRDU", { lines: `${DUST}M8 0.8V15.2` }], // 07
  ["DRSA", { lines: `${DUST}M8 0.8V15.2` }], // 07
  ["PY", { lines: `${DUST}M8 0.8V15.2` }], // 07
  ["BLPY", { lines: `${DUST}M8 0.8V15.2` }], // 07
  ["PO", { lines: "M11 2C4 0 4 6 8 5.5S11 3 7 4.5S4 10 8 9.8S11 7.4 7 8.8S5 15 11 14" }], // 08
  ["BR", { lines: "M2 6H14M2 10H14" }], // 10
  ["MIFG", { lines: "M2 4H7M9 4H14M2 8H7M9 8H14M2 12H14" }], // 12
  ["SQ", { lines: "M8 15 2.5 2 8 5 13.5 2Z" }], // 18
  ["FC", { lines: "M4.5 1.5 6.8 4V12L4.5 14.5M11.5 1.5 9.2 4V12L11.5 14.5" }], // 19
  ["SS", { lines: `${DUST}M1.5 8H14.5M12.3 6 14.5 8 12.3 10` }], // 31
  ["DS", { lines: `${DUST}M1.5 8H14.5M12.3 6 14.5 8 12.3 10` }], // 31
  ["+SS", { lines: `${DUST}M1 6.8H13M1 9.2H13M11.5 4.5 15 8 11.5 11.5` }], // 34
  ["+DS", { lines: `${DUST}M1 6.8H13M1 9.2H13M11.5 4.5 15 8 11.5 11.5` }], // 34
  ["DRSN", { lines: "M2 7H14M12 5 14 7 12 9M8 2V14M6 12 8 14 10 12" }], // 36
  ["BLSN", { lines: "M2 9H14M12 7 14 9 12 11M8 14V2M6 4 8 2 10 4" }], // 38
  ["BCFG", { lines: "M2 4H7M9 4H14M2 8H14M2 12H7M9 12H14" }], // 41
  ["PRFG", { lines: "M2 4H7M9 4H14M2 8H14M2 12H14" }], // 44
  ["FG", { lines: FOG }], // 45
  ["FZFG", { lines: `${FOG}M4.5 4 8 12 11.5 4` }], // 49
  ["IC", { lines: "M1.5 8H14.5M4 5.8 1.5 8 4 10.2M12 5.8 14.5 8 12 10.2" }], // 76
  ["SG", { lines: "M2 9.5H14M4.8 11.5H11.2L8 5Z" }], // 77
  ["PL", { lines: "M2 13.5H14L8 3Z", filled: rain([8, 10]).filled ?? "" }], // 79
  ["UP", { lines: UNKNOWN }],
]);

/** Up to two different marks at `y`, or two of the same for more of it. */
function above(marks: readonly Mark[], y: number, isDouble: boolean): Drawing {
  const [first, second = isDouble ? first : undefined] = marks;
  if (first === undefined) {
    return {};
  }
  return second === undefined ? first([8, y]) : joined([first([5, y]), second([11, y])]);
}

/** Drawn over a triangle, which has a bar unless the shower is light: 80 to 90. */
function shower(marks: readonly Mark[], intensity: WeatherCode["intensity"]): Drawing {
  const bar = intensity === "-" ? "" : "M5.4 9.8H10.6";
  return joined([above(marks, 3.2, intensity === "+"), { lines: `M3.8 7.2H12.2L8 15Z${bar}` }]);
}

/** 17 alone, and 95 to 99 with precipitation. */
function thunderstorm(marks: readonly Mark[], intensity: WeatherCode["intensity"]): Drawing {
  if (marks.length === 0) {
    return { lines: THUNDER };
  }
  const lines = intensity === "+" ? HEAVY_THUNDER_BELOW : THUNDER_BELOW;
  return joined([above(marks, 2.8, false), { lines }]);
}

/** 56, 57, 66 and 67. */
function freezing([mark]: readonly Mark[], intensity: WeatherCode["intensity"]): Drawing {
  const wave = { lines: "M1 9.5C1 3 8 3 8 8S15 13 15 6.5" };
  const second = intensity === "-" ? [] : [mark?.([11.5, 7.5]) ?? {}];
  return joined([wave, mark?.([4.5, 8.6]) ?? {}, ...second]);
}

/** 58, 59, 68 and 69: one over the other, or three of them. */
function mixed([a, b]: readonly [Mark, Mark], intensity: WeatherCode["intensity"]): Drawing {
  return intensity === "-"
    ? joined([a([8, 5]), b([8, 11])])
    : joined([b([8, 2.8]), a([8, 8]), b([8, 13.2])]);
}

/** The drawing of `weather`: that of its strongest part, when there is none for all of it. */
export function drawingOf({ code, intensity, descriptor, kinds }: WeatherCode): Drawing {
  const marks = [...MARKS].filter(([kind]) => kinds.includes(kind)).map(([, mark]) => mark);
  const [first, second] = marks;
  if (descriptor === "TS") {
    return thunderstorm(marks, intensity);
  }
  if (descriptor === "SH") {
    return shower(marks, intensity);
  }
  const fixed = [code, ...kinds.flatMap((kind) => [`${descriptor}${kind}`, kind])]
    .map((name) => FIXED.get(name))
    .find((drawing) => drawing !== undefined);
  if (first === undefined || fixed !== undefined) {
    return fixed ?? { lines: UNKNOWN };
  }
  if (descriptor === "FZ") {
    return freezing(marks, intensity);
  }
  return second === undefined
    ? joined(PLACES[intensity].map(first))
    : mixed([first, second], intensity);
}
