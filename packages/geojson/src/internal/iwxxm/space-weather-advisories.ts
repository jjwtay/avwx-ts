import type { IwxxmDocument } from "@avwx-ts/iwxxm";
import type { FeatureCollection, MultiPolygon, Polygon } from "geojson";

import type { SpaceWeatherAdvisoryProperties, ToGeoJsonOptions } from "../../types.js";
import { collectionOf, featuresOf } from "../collection.js";
import { defined, some } from "../defined.js";
import { isTrue, ofAdvisory } from "./advisories.js";
import { areaOf, limitsOf } from "./areas.js";
import { codeOf, given, reasonOf } from "./given.js";
import { momentOf } from "./times.js";
import { reportsOf } from "./links.js";

/**
 * Converts advisories for space weather of IWXXM to an area for each region, now and at each time that
 * it is expected, with `isForecast`. Regions can go around the earth or a pole, and the side of the day
 * is half of the earth.
 *
 * @param document - What `parseIwxxm` of `@avwx-ts/iwxxm-parser` gives. Other reports in it are ignored.
 * @param options - What happens with what is left out. That nothing is expected at a time is reported
 * too.
 * @returns The features, in the order of the document.
 */
export function spaceWeatherAdvisoriesToGeoJson(
  document: IwxxmDocument,
  options: ToGeoJsonOptions = {},
): FeatureCollection<Polygon | MultiPolygon, SpaceWeatherAdvisoryProperties> {
  return collectionOf(reportsOf(document), "reports", options, (advisory, report) => {
    if (advisory.kind !== "SpaceWeatherAdvisory") {
      return [];
    }
    const { effect: effects = [] } = advisory;
    const common = {
      product: "space-weather-advisory" as const,
      ...ofAdvisory(advisory, advisory.issuingSpaceWeatherCentre),
      hazard: some(effects)
        ?.map((effect) => effect.replace("_", " "))
        .join(" AND "),
      effects: some(effects),
    };
    return (advisory.analysis ?? []).flatMap(({ SpaceWeatherAnalysis: analysis }) => {
      const validAt = momentOf(analysis?.phenomenonTime);
      return (analysis?.intensityAndRegion ?? []).flatMap((part) => {
        const known = given(part)?.SpaceWeatherIntensityAndRegion;
        if (known === undefined) {
          report(
            `has nothing for ${validAt ?? "an unknown time"}: ${reasonOf(part) ?? ("href" in part ? "a link that leads nowhere" : "no reason given")}`,
          );
          return [];
        }
        return known.region.flatMap(({ SpaceWeatherRegion: region }) =>
          region === undefined
            ? []
            : featuresOf<Polygon | MultiPolygon, SpaceWeatherAdvisoryProperties>(
                areaOf(region.location, report),
                defined({
                  ...common,
                  validAt,
                  isForecast: isTrue(analysis?.timeIndicator === "FORECAST"),
                  qualifier: known.intensity,
                  regions: some(
                    region.locationIndicator.flatMap((link) => codeOf(given(link)) ?? []),
                  ),
                  ...limitsOf(region.location.AirspaceVolume, report),
                }),
                report,
              ),
        );
      });
    });
  });
}
