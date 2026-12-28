import type { AirMoisture } from "../types.js";
import { rounded } from "./rounded.js";

/** The constants of Alduchov and Eskridge (1996) for the Magnus formula, over water. */
const FACTOR = 17.625;
const OFFSET_C = 243.04;

const exponent = (temperatureC: number): number =>
  (FACTOR * temperatureC) / (OFFSET_C + temperatureC);

/**
 * The relative humidity over water, also below freezing, by the Magnus formula.
 *
 * A METAR usually has whole degrees, so the real humidity can differ by some percent.
 *
 * @param air - The temperature and the dew point.
 * @returns The humidity in percent, to a tenth and at most 100, or `undefined` when one of the two is
 * not known.
 *
 * @example
 * ```ts
 * import { relativeHumidityPct } from "@avwx-ts/derive";
 *
 * relativeHumidityPct({ temperatureC: 20, dewpointC: 10 }); // 52.5
 * ```
 */
export function relativeHumidityPct({ temperatureC, dewpointC }: AirMoisture): number | undefined {
  if (temperatureC === undefined || dewpointC === undefined) {
    return undefined;
  }
  const humidity = 100 * Math.exp(exponent(dewpointC) - exponent(temperatureC));
  return Math.min(100, rounded(humidity));
}
