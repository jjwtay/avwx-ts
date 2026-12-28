import type { MapSymbol, SymbolColors, WindSymbolOptions, WindWeather } from "../types.js";
import { pathOf, type Step, type SymbolElement } from "./elements.js";
import { symbolOf } from "./symbol-of.js";
import { textAt } from "./text.js";
import { SYMBOL_COLORS } from "./weather.js";
import { colorKey } from "./xml.js";

/** The width and the height that a wind barb needs, with its gusts. */
export const WIND_GRID = 160;
/** Where the shaft starts, outside of the circle of a station, and ends, beyond its texts. */
const START = 7;
const END = 50;
/** From the middle to the gusts. */
const GUSTS = 65;
const STEP = 4.5;
const BARB = 10;

/** The data of a path for wind from the north, with the station at `x` and `y`. */
function barbs(speed: number, x: number, y: number, side: 1 | -1): string {
  const rounded = Math.round(speed / 5) * 5;
  const flags = Math.floor(rounded / 50);
  const full = Math.floor((rounded % 50) / 10);
  const hasHalf = rounded % 10 === 5;
  const top = y - END;
  const out = x + side * BARB;
  // Half a barb alone is not at the end, so that it is not taken for a whole one.
  const isAlone = hasHalf && flags === 0 && full === 0;
  const afterFlags = top + flags * (STEP + 2);
  const halfAt = isAlone ? top + STEP : afterFlags + full * STEP;
  return [
    `M${x} ${y - START}V${top}`,
    ...Array.from({ length: flags }, (_, index) => {
      const at = top + index * (STEP + 2);
      return `M${x} ${at}L${out} ${at}L${x} ${at + STEP + 0.5}Z`;
    }),
    ...Array.from({ length: full }, (_, index) => {
      const at = afterFlags + index * STEP;
      return `M${x} ${at}L${out} ${at - 4}`;
    }),
    hasHalf ? `M${x} ${halfAt}l${(side * BARB) / 2} -2` : "",
  ].join("");
}

const ring = (x: number, y: number): string => `M${x - 10} ${y}a10 10 0 1 0 20 0a10 10 0 1 0 -20 0`;

/** What the wind is in English, or `undefined` when it is not known. */
export function windLabel(wind: WindWeather): string | undefined {
  const { windSpeedKt, windDirectionDeg, windIsVariable, windGustKt } = wind;
  if (windSpeedKt === undefined) {
    return undefined;
  }
  const gusts = windGustKt === undefined ? "" : `, gusts of ${windGustKt} kt`;
  if (windIsVariable) {
    return `variable wind at ${windSpeedKt} kt${gusts}`;
  }
  if (windSpeedKt === 0) {
    return `calm${gusts}`;
  }
  return windDirectionDeg === undefined
    ? undefined
    : `wind from ${windDirectionDeg}° at ${windSpeedKt} kt${gusts}`;
}

/** The elements for wind in two parts, so that texts between them hide none of it. */
interface WindLayers {
  /** The light edge of the lines. */
  readonly under: readonly SymbolElement[];
  readonly over: readonly SymbolElement[];
}

/** The elements for wind at a station at `x` and `y`. They are empty when it is not known. */
export function windAt(
  wind: WindWeather,
  [x, y]: readonly [number, number],
  { lines, halo }: SymbolColors,
  isSouthern: boolean,
): WindLayers {
  if (windLabel(wind) === undefined) {
    return { under: [], over: [] };
  }
  const { windSpeedKt = 0, windDirectionDeg = 0, windIsVariable, windGustKt } = wind;
  const hasDirection = !windIsVariable && windSpeedKt > 0;
  const path = hasDirection ? barbs(windSpeedKt, x, y, isSouthern ? -1 : 1) : ring(x, y);
  const steps: readonly Step[] = hasDirection ? [["rotate", windDirectionDeg, x, y]] : [];
  const angle = (hasDirection ? windDirectionDeg : 0) * (Math.PI / 180);
  const distance = hasDirection ? GUSTS : 17;
  const gusts =
    windGustKt === undefined
      ? []
      : [
          textAt(
            `G${windGustKt}`,
            [x + Math.sin(angle) * distance, y - Math.cos(angle) * distance],
            "middle",
            { text: lines, halo },
          ),
        ];
  return {
    under: [pathOf(path, { steps, stroke: halo, strokeWidth: 4 })],
    over: [
      pathOf(path, {
        steps,
        stroke: lines,
        strokeWidth: 1.5,
        ...(hasDirection && { fill: lines }),
        ...(windIsVariable && { dashes: [3, 4] }),
      }),
      ...gusts,
    ],
  };
}

/**
 * Draws wind as a barb, that points to where the wind comes from. A half line is 5 knots, a line 10
 * and a flag 50, rounded to 5 knots. Calm is a ring, and wind from changing directions a dashed ring.
 *
 * @param wind - The wind, such as the properties of a METAR.
 * @param options - The size, the colors and the hemisphere.
 * @returns The image, or `undefined` when the wind is not known.
 *
 * @example
 * ```ts
 * import { windBarb } from "@avwx-ts/symbols";
 *
 * windBarb({ windDirectionDeg: 270, windSpeedKt: 15 })?.label; // "Wind from 270° at 15 kt"
 * ```
 */
export function windBarb(
  wind: WindWeather,
  { size = WIND_GRID, colors = {}, isSouthern = false }: WindSymbolOptions = {},
): MapSymbol | undefined {
  const label = windLabel(wind);
  if (label === undefined) {
    return undefined;
  }
  const { under, over } = windAt(
    wind,
    [WIND_GRID / 2, WIND_GRID / 2],
    { ...SYMBOL_COLORS, ...colors },
    isSouthern,
  );
  return symbolOf({
    content: [...under, ...over],
    label,
    key: `wind/${label}/${isSouthern ? "south" : "north"}/${size}/${colorKey(colors)}`,
    size,
    grid: [WIND_GRID, WIND_GRID],
  });
}
