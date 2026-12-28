import type { MapSymbol, StationColors, StationSymbolOptions, StationWeather } from "../types.js";
import { groupOf, pathOf, type SymbolElement } from "./elements.js";
import { CIRCLE, skyCover } from "./sky.js";
import { symbolOf } from "./symbol-of.js";
import { textAt } from "./text.js";
import { altimeterText, ceilingText, temperatureText, visibilityText } from "./units.js";
import { SYMBOL_COLORS, WEATHER_GRID, weatherAt } from "./weather.js";
import { labelOf, weatherCodes } from "./weather-code.js";
import { WIND_GRID, windAt, windLabel } from "./wind.js";
import { colorKey } from "./xml.js";

/** The middle of the circle, from the left and from the top. */
const X = WIND_GRID / 2;
const Y = X;
/** From the middle of the circle to the texts, and from one line of them to the next. */
const GAP = 13;
const LINE = 13;
/** How many groups of weather have room. More than two are rare: 1 of 5,076 METARs had three. */
const MOST_WEATHER = 2;

/** The colors for flight categories of the Aviation Weather Center, dark enough for thin lines. */
const COLORS: StationColors = {
  ...SYMBOL_COLORS,
  text: "#111827",
  VFR: "#15803d",
  MVFR: "#1d4ed8",
  IFR: "#dc2626",
  LIFR: "#c026d3",
};

/** The circle with the cover of the sky. */
function circle(weather: StationWeather, colors: StationColors): SymbolElement {
  const { lines = "", filled = "" } = skyCover(weather);
  const { flightCategory } = weather;
  const color = flightCategory === undefined ? colors.lines : colors[flightCategory];
  const { halo } = colors;
  return groupOf(
    [["translate", X, Y]],
    [
      pathOf(CIRCLE, { stroke: halo, strokeWidth: 5, fill: halo }),
      ...(filled === "" ? [] : [pathOf(filled, { fill: color })]),
      pathOf(`${CIRCLE}${lines}`, { stroke: color, strokeWidth: 2 }),
    ],
  );
}

/**
 * Draws the weather at a station as a station plot, in the layout of the Aviation Weather Center:
 *
 * - In the middle a circle with the cover of the sky, in the color of the flight category, and the
 *   wind as a barb.
 * - On the left the temperature, the visibility and the weather, and the dew point.
 * - On the right the altimeter setting, the ceiling, and the station.
 *
 * What is not known is left out.
 *
 * @param weather - The weather, such as the properties of a feature of `metarsToGeoJson` or
 * `tafsToGeoJson`.
 * @param options - The size, the units, the colors and the hemisphere.
 * @returns The image, whose circle lies on the place. It has room for two groups of weather; the label
 * has all.
 *
 * @example
 * ```ts
 * import { stationSymbol } from "@avwx-ts/symbols";
 *
 * const { svg, anchor } = stationSymbol(feature.properties, { units: "aviation" });
 * ```
 */
export function stationSymbol(
  weather: StationWeather,
  { size = WIND_GRID, colors = {}, units = "us", isSouthern = false }: StationSymbolOptions = {},
): MapSymbol {
  const all = { ...COLORS, ...colors };
  const { stationId, temperatureC, dewpointC, visibilitySm, altimeterInHg, ceilingFtAgl } = weather;
  const codes = weatherCodes(weather.weather ?? "");
  const shown = codes.slice(0, MOST_WEATHER);
  const left = X - GAP;
  const right = X + GAP;
  const beforeWeather = left - shown.length * WEATHER_GRID;

  const text = (
    value: string | undefined,
    x: number,
    line: number,
    align: "start" | "end",
  ): readonly SymbolElement[] =>
    value === undefined ? [] : [textAt(value, [x, Y + line * LINE], align, all)];

  const wind = windAt(weather, [X, Y], all, isSouthern);
  const content = [
    ...wind.under,
    ...shown.map((code, index) =>
      weatherAt(code, [beforeWeather + index * WEATHER_GRID, Y - WEATHER_GRID / 2], all),
    ),
    circle(weather, all),
    ...text(
      temperatureC === undefined ? undefined : temperatureText(temperatureC, units),
      left,
      -1,
      "end",
    ),
    ...text(
      dewpointC === undefined ? undefined : temperatureText(dewpointC, units),
      left,
      1,
      "end",
    ),
    ...text(
      visibilitySm === undefined ? undefined : visibilityText(weather, units),
      beforeWeather,
      0,
      "end",
    ),
    ...text(
      altimeterInHg === undefined ? undefined : altimeterText(altimeterInHg, units),
      right,
      -1,
      "start",
    ),
    ...text(
      ceilingFtAgl === undefined ? undefined : ceilingText(ceilingFtAgl, units),
      right,
      0,
      "start",
    ),
    ...text(stationId, right, 1, "start"),
    ...wind.over,
  ];
  const label = [
    stationId,
    weather.flightCategory,
    skyCover(weather).label,
    ...codes.map(labelOf),
    windLabel(weather),
  ]
    .filter((part) => part !== undefined)
    .join(", ");

  return symbolOf({
    content,
    label,
    key: keyOf(weather, { size, colors, units, isSouthern }),
    size,
    grid: [WIND_GRID, WIND_GRID],
  });
}

/** All that the image depends on. */
function keyOf(weather: StationWeather, options: Required<StationSymbolOptions>): string {
  return `station/${JSON.stringify([
    weather.stationId,
    weather.flightCategory,
    skyCover(weather).label,
    weather.weather,
    windLabel(weather),
    weather.temperatureC,
    weather.dewpointC,
    weather.visibilitySm,
    weather.visibilityIsMore,
    weather.altimeterInHg,
    weather.ceilingFtAgl,
    options.units,
    options.isSouthern,
    options.size,
  ])}/${colorKey(options.colors)}`;
}
