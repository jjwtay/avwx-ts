import type { RunwayDirection, RunwayWind, SurfaceWind } from "../types.js";
import { rounded } from "./rounded.js";

/**
 * The wind along and across a runway, also for gusts.
 *
 * Both directions are from true north, as the wind of a METAR and a TAF is. The number of a runway, and
 * the wind that a tower or an ATIS says, are magnetic: do not mix them.
 *
 * @param wind - The wind at the surface.
 * @param runway - The direction in which one lands or takes off.
 * @returns The parts of the wind in knots, to a tenth, or `undefined` when the speed or the direction
 * is not known. That includes variable wind: its whole speed can come from any side.
 *
 * @example
 * ```ts
 * import { runwayWind } from "@avwx-ts/derive";
 *
 * runwayWind({ windDirectionDeg: 310, windSpeedKt: 20 }, { headingTrueDeg: 280 });
 * // { headwindKt: 17.3, crosswindKt: 10 }
 * ```
 */
export function runwayWind(
  { windDirectionDeg, windIsVariable, windSpeedKt, windGustKt }: SurfaceWind,
  { headingTrueDeg }: RunwayDirection,
): RunwayWind | undefined {
  if (windSpeedKt === 0 && !windGustKt) {
    return { headwindKt: 0, crosswindKt: 0 };
  }
  if (windSpeedKt === undefined || windDirectionDeg === undefined || windIsVariable) {
    return undefined;
  }
  const angle = (windDirectionDeg - headingTrueDeg) * (Math.PI / 180);
  const along = (speed: number): number => rounded(speed * Math.cos(angle));
  const across = (speed: number): number => rounded(speed * Math.sin(angle));
  return {
    headwindKt: along(windSpeedKt),
    crosswindKt: across(windSpeedKt),
    ...(windGustKt !== undefined && {
      headwindGustKt: along(windGustKt),
      crosswindGustKt: across(windGustKt),
    }),
  };
}
