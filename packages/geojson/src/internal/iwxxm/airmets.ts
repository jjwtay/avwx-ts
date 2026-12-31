import type { IwxxmDocument } from "@avwx-ts/iwxxm";
import type { FeatureCollection, MultiPolygon, Polygon } from "geojson";

import type { AirmetProperties, ToGeoJsonOptions } from "../../types.js";
import { collectionOf, featuresOf } from "../collection.js";
import { defined } from "../defined.js";
import { areaOf, limitsOf } from "./areas.js";
import { hazardOfReport, movementOf } from "./hazards.js";
import { degreesOf, knotsOf, statuteMilesOf } from "./quantities.js";
import { weatherOf } from "./surface-weather.js";
import { reportsOf } from "./links.js";

/**
 * Converts AIRMETs of IWXXM to a feature for each of their areas. The G-AIRMETs of the United States
 * are another product, with a function in `@avwx-ts/geojson/awc`.
 *
 * @param document - What `parseIwxxm` of `@avwx-ts/iwxxm-parser` gives. Other reports in it are ignored.
 * @param options - What happens with AIRMETs that are left out.
 * @returns The features, in the order of the document. An AIRMET without an area is left out.
 */
export function airmetsToGeoJson(
  document: IwxxmDocument,
  options: ToGeoJsonOptions = {},
): FeatureCollection<Polygon | MultiPolygon, AirmetProperties> {
  return collectionOf(reportsOf(document), "reports", options, (airmet, report) => {
    if (airmet.kind !== "AIRMET") {
      return [];
    }
    const members = airmet.analysis?.AIRMETEvolvingConditionCollection?.member ?? [];
    if (members.length === 0) {
      report("has no position");
    }
    return members.flatMap(({ AIRMETEvolvingCondition: condition }) => {
      if (condition === undefined) {
        return [];
      }
      const properties: AirmetProperties = defined({
        product: "airmet" as const,
        ...hazardOfReport(airmet),
        ...limitsOf(condition.geometry.AirspaceVolume, report),
        ...movementOf(condition, report),
        windDirectionDeg: degreesOf(condition.surfaceWindDirection, report),
        windSpeedKt: knotsOf(condition.surfaceWindSpeed, report),
        visibilitySm: statuteMilesOf(condition.surfaceVisibility, report),
        weather: weatherOf(condition.surfaceVisibilityCause),
        rawText: airmet.rawText,
      });
      return featuresOf(areaOf(condition.geometry, report), properties, report);
    });
  });
}
