import type { MapSymbol, SymbolColors, WeatherSymbolOptions } from "../types.js";
import type { Drawing } from "./marks.js";
import { labelOf, type WeatherCode, weatherCodes } from "./weather-code.js";
import { drawingOf } from "./weather-drawing.js";
import { colorKey, escaped, symbolOf } from "./xml.js";

/** The width and the height of the grid that weather is drawn on. */
export const WEATHER_GRID = 16;

/** Dark lines with a light edge. */
export const SYMBOL_COLORS: SymbolColors = { lines: "#1f2937", halo: "#ffffff" };

/** Marks what is not at the station, but near it. */
const PARENTHESES = "M2.5 1Q-0.6 8 2.5 15M13.5 1Q16.6 8 13.5 15";

function paths({ lines = "", filled = "" }: Drawing, { lines: color, halo }: SymbolColors): string {
  const all = `${lines}${filled}`;
  return [
    `<path d="${all}" stroke="${escaped(halo)}" stroke-width="4"/>`,
    lines === "" ? "" : `<path d="${lines}" stroke="${escaped(color)}" stroke-width="1.4"/>`,
    filled === "" ? "" : `<path d="${filled}" fill="${escaped(color)}"/>`,
  ].join("");
}

/** The elements for one group, with the upper left corner of its grid at `x` and `y`. */
export function weatherAt(
  weather: WeatherCode,
  [x, y]: readonly [number, number],
  colors: SymbolColors,
): string {
  const drawing = paths(drawingOf(weather), colors);
  const content = weather.isNear
    ? `${paths({ lines: PARENTHESES }, colors)}<g transform="translate(2.8 2.8) scale(.65)">${drawing}</g>`
    : drawing;
  return `<g transform="translate(${x} ${y})">${content}</g>`;
}

/**
 * Draws the weather of a METAR or a TAF, by the symbols of WMO for present weather.
 *
 * @param weather - The codes, such as `-SN BR`. Each is drawn, next to each other.
 * @param options - The size and the colors.
 * @returns The image, or `undefined` when there is no weather. A code that is not known is a question
 * mark, and is in the label.
 *
 * @example
 * ```ts
 * import { weatherSymbol } from "@avwx-ts/symbols";
 *
 * weatherSymbol("-SN BR")?.label; // "Light snow, mist"
 * ```
 */
export function weatherSymbol(
  weather: string,
  { size = 32, colors = {} }: WeatherSymbolOptions = {},
): MapSymbol | undefined {
  const codes = weatherCodes(weather);
  if (codes.length === 0) {
    return undefined;
  }
  const all = { ...SYMBOL_COLORS, ...colors };
  return symbolOf({
    content: codes.map((code, index) => weatherAt(code, [index * WEATHER_GRID, 0], all)).join(""),
    label: codes.map(labelOf).join(", "),
    key: `weather/${JSON.stringify(codes.map(({ code }) => code))}/${size}/${colorKey(colors)}`,
    size,
    grid: [WEATHER_GRID * codes.length, WEATHER_GRID],
  });
}
