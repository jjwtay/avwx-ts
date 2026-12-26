import type { Conditions, FlightCategory } from "../types.js";
import { ceilingFtAgl } from "./ceiling.js";

/**
 * The flight category, by the worse of the visibility and the ceiling:
 *
 * | Category | Visibility        | Ceiling              |
 * | -------- | ----------------- | -------------------- |
 * | `LIFR`   | below 1 mile      | below 500 feet       |
 * | `IFR`    | below 3 miles     | below 1,000 feet     |
 * | `MVFR`   | up to 5 miles     | up to 3,000 feet     |
 * | `VFR`    | more than 5 miles | above that, or none  |
 *
 * It is what the Aviation Weather Center gives. As there, a hidden sky whose vertical visibility
 * is not known counts as no ceiling.
 *
 * @param conditions - The visibility and the sky.
 * @returns The category, or `undefined` when nothing is known of the visibility or of the sky.
 *
 * @example
 * ```ts
 * import { flightCategory } from "@avwx-ts/derive";
 *
 * flightCategory({ visibilitySm: 10, clouds: [{ cover: "OVC", baseFtAgl: 800 }] }); // "IFR"
 * ```
 */
export function flightCategory(conditions: Conditions): FlightCategory | undefined {
  const { visibilitySm, clouds = [], verticalVisibilityFt } = conditions;
  if (visibilitySm === undefined || (clouds.length === 0 && verticalVisibilityFt === undefined)) {
    return undefined;
  }
  const ceiling = ceilingFtAgl(conditions) ?? Infinity;
  if (visibilitySm < 1 || ceiling < 500) {
    return "LIFR";
  }
  if (visibilitySm < 3 || ceiling < 1000) {
    return "IFR";
  }
  return visibilitySm <= 5 || ceiling <= 3000 ? "MVFR" : "VFR";
}
