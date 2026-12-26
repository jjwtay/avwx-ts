import type { Sky } from "../types.js";

/** What covers more than half of the sky. */
const CEILINGS: ReadonlySet<string | undefined> = new Set(["BKN", "OVC", "OVX"]);

/**
 * The ceiling: the lowest base of a layer that covers more than half of the sky, or the vertical
 * visibility when the sky is hidden.
 *
 * @param sky - The clouds and the vertical visibility.
 * @returns The ceiling in feet above the ground, or `undefined` when there is none, or when the
 * height is not known.
 *
 * @example
 * ```ts
 * import { ceilingFtAgl } from "@avwx-ts/derive";
 *
 * ceilingFtAgl({ clouds: [{ cover: "SCT", baseFtAgl: 800 }, { cover: "BKN", baseFtAgl: 1200 }] });
 * // 1200
 * ```
 */
export function ceilingFtAgl({ clouds = [], verticalVisibilityFt }: Sky): number | undefined {
  const heights = [
    ...clouds.filter(({ cover }) => CEILINGS.has(cover)).map(({ baseFtAgl }) => baseFtAgl),
    verticalVisibilityFt,
  ].filter((height) => height !== undefined);
  return heights.length === 0 ? undefined : Math.min(...heights);
}
