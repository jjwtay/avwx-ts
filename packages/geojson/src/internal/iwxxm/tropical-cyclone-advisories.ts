import type {
  IwxxmDocument,
  TropicalCycloneForecastConditionsType,
  TropicalCycloneObservedConditionsType,
} from "@avwx-ts/iwxxm";
import type { FeatureCollection, MultiPolygon, Point, Polygon } from "geojson";

import type { ToGeoJsonOptions, TropicalCycloneAdvisoryProperties } from "../../types.js";
import { collectionOf, featuresOf, type Report } from "../collection.js";
import { defined } from "../defined.js";
import { ofAdvisory } from "./advisories.js";
import { areaOf, limitsOf, pointIn } from "./areas.js";
import { given } from "./given.js";
import { CHANGES, directionOf } from "./hazards.js";
import { degreesOf, hectopascalsOf, knotsOf } from "./quantities.js";
import { momentOf } from "./times.js";
import { reportsOf } from "./links.js";

/** What only is known of a cyclone that is observed. */
function observedOf(now: TropicalCycloneObservedConditionsType, report: Report) {
  const isStill = now.movement === "STATIONARY";
  return {
    movementDirection: isStill ? undefined : directionOf(degreesOf(now.movementDirection, report)),
    movementSpeedKt: isStill ? 0 : knotsOf(now.movementSpeed, report),
    change: CHANGES[now.intensityChange],
    centralPressureHpa: hectopascalsOf(now.centralPressure, report),
  };
}

/** The center of the cyclone, or nothing when it is not known, or when there is none any more. */
function centerOf(
  conditions: TropicalCycloneObservedConditionsType | TropicalCycloneForecastConditionsType,
  properties: TropicalCycloneAdvisoryProperties,
  report: Report,
) {
  const place = pointIn(given(conditions.tropicalCyclonePosition));
  if (place === undefined) {
    report(`has no position for ${properties.validAt ?? "an unknown time"}`);
    return [];
  }
  return featuresOf(place, properties, report);
}

/**
 * Converts advisories for tropical cyclones of IWXXM to a point for the center now, with the `hazard`
 * `TC`, an area for each part with cumulonimbus, with `CB`, and a point for each place where the center
 * is expected, with `isForecast`.
 *
 * @param document - What `parseIwxxm` of `@avwx-ts/iwxxm-parser` gives. Other reports in it are ignored.
 * @param options - What happens with what is left out.
 * @returns The features, in the order of the document.
 */
export function tropicalCycloneAdvisoriesToGeoJson(
  document: IwxxmDocument,
  options: ToGeoJsonOptions = {},
): FeatureCollection<Polygon | MultiPolygon | Point, TropicalCycloneAdvisoryProperties> {
  return collectionOf<
    IwxxmDocument["reports"][number],
    Polygon | MultiPolygon | Point,
    TropicalCycloneAdvisoryProperties
  >(reportsOf(document), "reports", options, (advisory, report) => {
    if (advisory.kind !== "TropicalCycloneAdvisory") {
      return [];
    }
    const cycloneName = advisory.tropicalCycloneName?.TropicalCyclone?.nameElement;
    const common = {
      product: "tropical-cyclone-advisory" as const,
      ...ofAdvisory(advisory, advisory.issuingTropicalCycloneAdvisoryCentre),
      cycloneName,
    };
    const now = advisory.observation?.TropicalCycloneObservedConditions;
    const validAt = momentOf(now?.phenomenonTime);
    return [
      ...(now === undefined
        ? []
        : centerOf(
            now,
            defined({
              ...common,
              hazard: "TC" as const,
              qualifier: cycloneName,
              validAt,
              ...observedOf(now, report),
              windSpeedKt: knotsOf(now.maximumSurfaceWindSpeed, report),
            }),
            report,
          )),
      ...(now?.cumulonimbusCloudLocation ?? []).flatMap((location) => {
        const volume = given(location);
        return volume === undefined
          ? []
          : featuresOf(
              areaOf(volume, report),
              defined({
                ...common,
                hazard: "CB" as const,
                validAt,
                ...limitsOf(volume.AirspaceVolume, report),
              }),
              report,
            );
      }),
      ...(advisory.forecast ?? []).flatMap(({ TropicalCycloneForecastConditions: later }) =>
        later === undefined
          ? []
          : centerOf(
              later,
              defined({
                ...common,
                hazard: "TC" as const,
                qualifier: cycloneName,
                validAt: momentOf(later.phenomenonTime),
                isForecast: true as const,
                windSpeedKt: knotsOf(later.maximumSurfaceWindSpeed, report),
              }),
              report,
            ),
      ),
    ];
  });
}
