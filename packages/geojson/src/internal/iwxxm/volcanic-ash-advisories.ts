import type { IwxxmDocument, VolcanicAshAdvisory } from "@avwx-ts/iwxxm";
import type { Feature, FeatureCollection, MultiPolygon, Point, Polygon } from "geojson";

import type { ToGeoJsonOptions, VolcanicAshAdvisoryProperties } from "../../types.js";
import { collectionOf, featuresOf, type Report } from "../collection.js";
import { defined } from "../defined.js";
import { isTrue, ofAdvisory } from "./advisories.js";
import { areaOf, limitsOf, pointIn } from "./areas.js";
import { given } from "./given.js";
import { movementOf } from "./hazards.js";
import { feetOf } from "./quantities.js";
import { momentOf } from "./times.js";
import { reportsOf } from "./links.js";

type AshFeature = Feature<Polygon | MultiPolygon | Point, VolcanicAshAdvisoryProperties>;

/** The ash that is observed or estimated, and then the ash that is expected, as one kind of thing. */
function cloudsIn({ observation, forecast = [] }: VolcanicAshAdvisory) {
  const now = observation?.VolcanicAshObservedOrEstimatedConditions;
  return [
    ...(now === undefined
      ? []
      : [
          {
            status: now.status,
            validAt: momentOf(given(now.phenomenonTime)),
            isEstimated: isTrue(now.isEstimated),
            clouds: (now.ashCloud ?? []).flatMap(
              (cloud) => given(cloud)?.VolcanicAshCloudObservedOrEstimated ?? [],
            ),
          },
        ]),
    ...forecast.flatMap(({ VolcanicAshForecastConditions: later }) =>
      later === undefined
        ? []
        : [
            {
              status: later.status,
              validAt: momentOf(later.phenomenonTime),
              isForecast: true as const,
              clouds: (later.ashCloud ?? []).flatMap(
                (cloud) => given(cloud)?.VolcanicAshCloudForecast ?? [],
              ),
            },
          ],
    ),
  ];
}

/** The volcano, or nothing when it is not known where it is. */
function volcanoOf(
  advisory: VolcanicAshAdvisory,
  common: Omit<VolcanicAshAdvisoryProperties, "hazard">,
  report: Report,
): readonly AshFeature[] {
  const place = pointIn(advisory.volcano?.Volcano?.position);
  const elevationFt = feetOf(advisory.sourceElevationAMSL, report);
  return place === undefined
    ? []
    : featuresOf(place, defined({ ...common, hazard: "VOLCANO" as const, elevationFt }), report);
}

/**
 * Converts advisories for volcanic ash of IWXXM to a point for the volcano, with the `hazard`
 * `VOLCANO`, and an area for each cloud of ash, with `VA`. Those that are expected have `isForecast`.
 *
 * @param document - What `parseIwxxm` of `@avwx-ts/iwxxm-parser` gives. Other reports in it are ignored.
 * @param options - What happens with what is left out. That there is no ash at a time, or that it
 * cannot be seen, is reported too.
 * @returns The features, in the order of the document.
 */
export function volcanicAshAdvisoriesToGeoJson(
  document: IwxxmDocument,
  options: ToGeoJsonOptions = {},
): FeatureCollection<Polygon | MultiPolygon | Point, VolcanicAshAdvisoryProperties> {
  return collectionOf(reportsOf(document), "reports", options, (advisory, report) => {
    if (advisory.kind !== "VolcanicAshAdvisory") {
      return [];
    }
    const common = defined({
      product: "volcanic-ash-advisory" as const,
      ...ofAdvisory(advisory, advisory.issuingVolcanicAshAdvisoryCentre),
      qualifier: advisory.volcano?.Volcano?.nameElement,
      region: given(advisory.stateOrRegion)?.value,
    });
    return [
      ...volcanoOf(advisory, common, report),
      ...cloudsIn(advisory).flatMap(({ status, clouds, ...when }): readonly AshFeature[] => {
        if (clouds.length === 0) {
          report(`has no ash for ${when.validAt ?? "an unknown time"}: ${status}`);
        }
        return clouds.flatMap((cloud) => {
          const extent = given(cloud.ashCloudExtent);
          return featuresOf(
            extent && areaOf(extent, report),
            defined({
              ...common,
              hazard: "VA" as const,
              ...when,
              ...limitsOf(extent?.AirspaceVolume, report),
              ...("directionOfMotion" in cloud ? movementOf(cloud, report) : {}),
            }),
            report,
          );
        });
      }),
    ];
  });
}
