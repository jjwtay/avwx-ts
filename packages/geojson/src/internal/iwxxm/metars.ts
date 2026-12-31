import type { IwxxmDocument, METAR, SPECI } from "@avwx-ts/iwxxm";
import type { FeatureCollection, Point } from "geojson";

import type { MetarProperties, ToGeoJsonOptions } from "../../types.js";
import { collectionOf, featuresOf, type Report } from "../collection.js";
import { defined } from "../defined.js";
import { aerodromeOf } from "./aerodrome.js";
import { given } from "./given.js";
import { celsiusOf, inchesOfMercuryOf } from "./quantities.js";
import { surfaceWeather } from "./surface-weather.js";
import { reportsOf } from "./links.js";

function conditionsOf(metar: METAR | SPECI, text: string | undefined, report: Report) {
  const observation = given(metar.observation)?.MeteorologicalAerodromeObservation;
  if (observation === undefined) {
    return {};
  }
  const visibility = given(observation.visibility)?.AerodromeHorizontalVisibility;
  return {
    ...surfaceWeather(
      {
        isCavok: observation.cloudAndVisibilityOK,
        wind: given(observation.surfaceWind)?.AerodromeSurfaceWind,
        visibility: visibility?.prevailingVisibility,
        visibilityOperator: visibility?.prevailingVisibilityOperator,
        weather: observation.presentWeather,
        sky: given(observation.cloud)?.AerodromeCloud,
        cloud: observation.cloud,
      },
      text,
      report,
    ),
    altimeterInHg: inchesOfMercuryOf(observation.qnh, report),
    temperatureC: celsiusOf(observation.airTemperature, report),
    dewpointC: celsiusOf(observation.dewpointTemperature, report),
  };
}

/**
 * Converts METARs and SPECIs of IWXXM to a point each. The units are converted, and rounded. The
 * trends of a METAR, which are forecasts, have no feature.
 *
 * @param document - What `parseIwxxm` of `@avwx-ts/iwxxm-parser` gives. Other reports in it are ignored.
 * @param options - What happens with reports that are left out.
 * @returns The features, in the order of the document. One without a position is left out.
 *
 * @example
 * ```ts
 * import { metarsToGeoJson } from "@avwx-ts/geojson/iwxxm";
 * import { parseIwxxm } from "@avwx-ts/iwxxm-parser";
 *
 * const { features } = metarsToGeoJson(parseIwxxm(xml, adapter));
 * features.filter(({ properties }) => properties.flightCategory === "IFR");
 * ```
 */
export function metarsToGeoJson(
  document: IwxxmDocument,
  options: ToGeoJsonOptions = {},
): FeatureCollection<Point, MetarProperties> {
  return collectionOf(reportsOf(document), "reports", options, (metar, report) => {
    if (metar.kind !== "METAR" && metar.kind !== "SPECI") {
      return [];
    }
    const { point, stationId, elevationM } = aerodromeOf(metar.aerodrome, report);
    const properties: MetarProperties = defined({
      product: "metar" as const,
      stationId,
      observedAt: metar.observationTime?.TimeInstant?.timePosition?.value,
      reportType: metar.kind,
      ...conditionsOf(metar, metar.rawText, report),
      elevationM,
      rawText: metar.rawText,
    });
    return featuresOf(point, properties, report);
  });
}
