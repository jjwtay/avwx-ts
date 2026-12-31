/** Compares the flight category that is calculated with the one that AWC gives. */
import type { parseMetars } from "@avwx-ts/awc-parser/metar";
import { flightCategory } from "@avwx-ts/derive";
import type { MetarProperties } from "@avwx-ts/geojson";

/**
 * Whether AWC did not count a vertical visibility of 0, and gives the category without it: `IFR` for
 * `2200 -SN VV000` of ENHF on December 31, 2026. A sky that is hidden down to the ground is `LIFR`.
 */
function isWithoutZero(properties: MetarProperties, given: string): boolean {
  const { verticalVisibilityFt, ...others } = properties;
  return verticalVisibilityFt === 0 && flightCategory(others) === given;
}

/** The METARs whose flight category is not that of AWC. */
export function otherCategories(
  { data }: ReturnType<typeof parseMetars>,
  properties: readonly unknown[],
): readonly string[] {
  // By their text, since METARs without a position have no feature.
  const byText = new Map(
    (properties as readonly MetarProperties[]).map((one) => [one.rawText, one]),
  );
  const others = (data.METAR ?? []).filter(({ raw_text, flight_category = "" }) => {
    const one = byText.get(raw_text);
    return (
      one !== undefined &&
      (one.flightCategory ?? "") !== flight_category &&
      !isWithoutZero(one, flight_category)
    );
  });
  return others.length === 0
    ? []
    : [`${others.length} have another flight category, such as ${others[0]?.raw_text}`];
}
