import type { IcaoAreaStyle, IcaoStyleOptions, IcaoWeather } from "../types.js";
import { altitudeLabel, altitudeText, rangeLabel } from "./altitudes.js";
import { chartHazard, isOfSpace } from "./chart-hazards.js";
import { joined, namesOf } from "./names.js";
import { SYMBOL_COLORS } from "./weather.js";
import { capitalized } from "./xml.js";

type Line = Pick<IcaoAreaStyle, "edge" | "width" | "dashes">;

/** Areas of significant weather. */
const SCALLOPED: Line = { edge: "scalloped", width: 1.5, dashes: [] };
const HEAVY_BROKEN: Line = { edge: "line", width: 3, dashes: [10, 6] };
const HEAVY: Line = { edge: "line", width: 4, dashes: [] };
const THIN: Line = { edge: "line", width: 1.5, dashes: [] };
const THIN_BROKEN: Line = { edge: "line", width: 1.5, dashes: [6, 4] };

const LINES: ReadonlyMap<string | undefined, Line> = new Map([
  ["TURB", HEAVY_BROKEN],
  ["TURB-HI", HEAVY_BROKEN],
  ["TURB-LO", HEAVY_BROKEN],
  ["JETSTREAM", HEAVY],
  ["VA", THIN],
  ["TROPOPAUSE", THIN],
  ["FZLVL", THIN_BROKEN],
  ["M_FZLVL", THIN_BROKEN],
]);

/** What the text has instead of the hazard, for what is a height. */
const LEVELS: ReadonlyMap<string | undefined, string> = new Map([
  ["TROPOPAUSE", ""],
  ["FZLVL", "0°:"],
]);

/** The heights, the top over the base. `XXX` is for the one that is not given. */
function heightsOf({ baseFtMsl: base, topFtMsl: top }: IcaoWeather): string | undefined {
  return base === undefined && top === undefined
    ? undefined
    : [top, base].map((one) => (one === undefined ? "XXX" : altitudeText(one))).join("\n");
}

/** What it says in English, with `more` before the heights. */
export function icaoLabel(weather: IcaoWeather, ...more: readonly (string | undefined)[]): string {
  const { hazard: code, qualifier, levelFtMsl: level, isForecast } = weather;
  return joined(
    [
      namesOf(code, qualifier, chartHazard(code)).label,
      ...more,
      level === undefined ? undefined : altitudeLabel(level),
      rangeLabel({ base: weather.baseFtMsl, top: weather.topFtMsl }),
      isForecast ? "forecast" : undefined,
    ],
    ", ",
  );
}

/**
 * Gives the style of an area or a line in the way of the international charts, by the sheet of notations
 * of ICAO and WMO (model SN): in one color, without a filling, with
 *
 * - a scalloped edge for areas of significant weather, such as cumulonimbus and icing,
 * - a heavy broken line for turbulence,
 * - a heavy line for the axis of a jet stream,
 * - a thin line for volcanic ash.
 *
 * The sheet has nothing for space weather, which gets a thin line too.
 *
 * @param weather - The hazard and its heights, such as the properties of a feature of
 * `significantWeatherToGeoJson`, of an advisory, or of a SIGMET.
 * @param options - The color.
 * @returns The style, as plain data. The text has the top over the base in hundreds of feet, with `XXX`
 * for one that is not given.
 *
 * @example
 * ```ts
 * import { icaoStyle } from "@avwx-ts/symbols";
 *
 * const { edge, text } = icaoStyle({ hazard: "CB", qualifier: "ISOL EMBD", topFtMsl: 45000 });
 * edge; // "scalloped"
 * text; // "ISOL EMBD CB\n450\nXXX"
 * ```
 */
export function icaoStyle(
  weather: IcaoWeather,
  { color = SYMBOL_COLORS.lines }: IcaoStyleOptions = {},
): IcaoAreaStyle {
  const { hazard: code, qualifier, levelFtMsl: level } = weather;
  const sign = LEVELS.get(code);
  const text =
    sign !== undefined && level !== undefined
      ? `${sign}${altitudeText(level)}`
      : joined([namesOf(code, qualifier, chartHazard(code)).text, heightsOf(weather)], "\n");
  return {
    color,
    ...(LINES.get(code) ?? (isOfSpace(code) ? THIN : SCALLOPED)),
    fillOpacity: 0,
    // The wind on a jet stream has the text.
    text: code === "JETSTREAM" ? "" : text,
    label: capitalized(icaoLabel(weather)),
  };
}
