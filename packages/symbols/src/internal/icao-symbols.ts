import type { IcaoSymbolOptions, IcaoWeather, MapSymbol, SymbolColors } from "../types.js";
import { altitudeText } from "./altitudes.js";
import { chartGlyph, VOLCANO_FOOT } from "./chart-glyphs.js";
import { groupOf, pathOf, type Step } from "./elements.js";
import { boxed, type Drawn, inDiamond, pointed } from "./frames.js";
import { GRID } from "./glyph.js";
import { icaoLabel } from "./icao-areas.js";
import { jetWind } from "./jet-wind.js";
import { symbolOf } from "./symbol-of.js";
import { SYMBOL_COLORS } from "./weather.js";
import { windLabel } from "./wind.js";
import { colorKey } from "./xml.js";

/** A drawing, and what its label says before the heights. */
interface Symbol extends Drawn {
  readonly more?: string | undefined;
}

/** The wind on a jet stream, or `undefined` for its axis, which has no wind. */
function ofJet(
  weather: IcaoWeather,
  colors: SymbolColors,
  isSouthern: boolean,
): Symbol | undefined {
  const { windDirectionDeg: from, windSpeedKt: speed, levelFtMsl: level } = weather;
  const { strongWindBaseFtMsl: base, strongWindTopFtMsl: top } = weather;
  if (from === undefined || speed === undefined) {
    return undefined;
  }
  const texts = [
    level === undefined ? [] : `FL${altitudeText(level)}`,
    base === undefined || top === undefined ? [] : `${altitudeText(base)}/${altitudeText(top)}`,
  ].flat();
  return {
    ...jetWind({ from, speed, texts }, colors, isSouthern),
    more: windLabel({ windDirectionDeg: from, windSpeedKt: speed }),
  };
}

function ofTropopause(weather: IcaoWeather, colors: SymbolColors): Symbol | undefined {
  const { levelFtMsl: level, extreme } = weather;
  if (level === undefined) {
    return undefined;
  }
  const text = altitudeText(level);
  return extreme === undefined ? boxed(text, colors) : pointed(text, extreme, colors);
}

/** One of the symbols without a text. */
function ofGlyph(
  { hazard, qualifier }: IcaoWeather,
  { lines: color, halo }: SymbolColors,
  isSouthern: boolean,
): Symbol | undefined {
  const glyph = chartGlyph(hazard, qualifier);
  if (glyph === undefined) {
    return undefined;
  }
  const { lines = "", filled = "" } = glyph;
  const mirror: readonly Step[] =
    isSouthern && hazard === "TC"
      ? [
          ["translate", GRID, 0],
          ["scale", -1, 1],
        ]
      : [];
  return {
    content: [
      groupOf(mirror, [
        pathOf(lines, { stroke: halo, strokeWidth: 6 }),
        ...(filled === "" ? [] : [pathOf(filled, { fill: color })]),
        pathOf(lines, { stroke: color, strokeWidth: 2.2 }),
      ]),
    ],
    grid: [GRID, GRID],
  };
}

function drawn(
  weather: IcaoWeather,
  colors: SymbolColors,
  isSouthern: boolean,
): Symbol | undefined {
  const { hazard, windSpeedKt: speed, levelFtMsl: level } = weather;
  switch (hazard) {
    case "JETSTREAM":
      return ofJet(weather, colors, isSouthern);
    case "TROPOPAUSE":
      return ofTropopause(weather, colors);
    case "FZLVL":
      return level === undefined ? undefined : boxed(`0°:${altitudeText(level)}`, colors);
    case "SFC_WND":
      return speed === undefined
        ? undefined
        : { ...inDiamond(String(speed), colors), more: `${speed} kt` };
    default:
      return ofGlyph(weather, colors, isSouthern);
  }
}

/**
 * Draws a symbol of the international charts, by the sheet of notations of ICAO and WMO (model SN):
 *
 * - cyclones, volcanic eruptions, releases of radioactive materials, storms of sand and dust,
 * - moderate and severe turbulence and icing, mountain waves, hidden mountains,
 * - the height of the tropopause and of the freezing level, and strong wind at the surface,
 * - the wind on a jet stream, with its height, and those between which it has 80 knots.
 *
 * @param weather - What it is, such as the properties of a feature of `significantWeatherToGeoJson`, of
 * an advisory, or of a SIGMET.
 * @param options - The size, the colors and the hemisphere.
 * @returns The image, or `undefined` when the sheet has no symbol for it, such as for cumulonimbus or
 * light turbulence, or when the height or the wind that it shows is not known. The dot at the foot of a
 * volcano lies on the place, and the middle of all others.
 *
 * @example
 * ```ts
 * import { icaoSymbol } from "@avwx-ts/symbols";
 *
 * icaoSymbol({ hazard: "VOLCANO", qualifier: "ETNA" })?.label; // "Volcanic eruption, ETNA"
 * icaoSymbol({ hazard: "CB" }); // undefined
 * ```
 */
export function icaoSymbol(
  weather: IcaoWeather,
  { size = GRID, colors = {}, isSouthern = false }: IcaoSymbolOptions = {},
): MapSymbol | undefined {
  const symbol = drawn(weather, { ...SYMBOL_COLORS, ...colors }, isSouthern);
  if (symbol === undefined) {
    return undefined;
  }
  const { content, grid, more } = symbol;
  const label = icaoLabel(weather, more);
  const { extreme } = weather;
  return symbolOf({
    content,
    label: extreme === undefined ? label : `${extreme} point of the ${label}`,
    key: `icao/${JSON.stringify([
      weather.hazard,
      label,
      extreme,
      weather.strongWindBaseFtMsl,
      weather.strongWindTopFtMsl,
      isSouthern,
      size,
    ])}/${colorKey(colors)}`,
    size: (size * grid[1]) / GRID,
    grid,
    ...(weather.hazard === "VOLCANO" ? { anchor: VOLCANO_FOOT } : {}),
  });
}
