import type { Response } from "@avwx-ts/awc/metar";
import type { FeatureCollection, Point } from "geojson";

import type { MetarProperties, ToGeoJsonOptions } from "../../types.js";
import { collectionOf, featuresOf } from "../collection.js";
import { defined } from "../defined.js";
import { elevationOf, pointOf } from "./point.js";
import { surfaceWeather } from "./surface-weather.js";

/**
 * Converts METARs to a point each.
 *
 * @param response - What `parseMetars` of `@avwx-ts/awc-parser/metar` gives.
 * @param options - What happens with what is left out.
 * @returns The features, in the order of the document. One without a position is left out.
 *
 * @example
 * ```ts
 * import { parseMetars } from "@avwx-ts/awc-parser/metar";
 * import { metarsToGeoJson } from "@avwx-ts/geojson/awc";
 *
 * const { features } = metarsToGeoJson(parseMetars(xml, adapter));
 * features.filter(({ properties }) => properties.flightCategory === "IFR");
 * ```
 */
export function metarsToGeoJson(
  response: Response,
  options: ToGeoJsonOptions = {},
): FeatureCollection<Point, MetarProperties> {
  return collectionOf(response.data.METAR, "data.METAR", options, (metar, report) => {
    const point = pointOf(metar);
    if (point === undefined) {
      report("has no position");
      return [];
    }
    const properties: MetarProperties = defined({
      product: "metar" as const,
      stationId: metar.station_id,
      observedAt: metar.observation_time,
      reportType: metar.metar_type,
      ...surfaceWeather(metar, metar.raw_text, report),
      temperatureC: metar.temp_c,
      dewpointC: metar.dewpoint_c,
      seaLevelPressureHpa: metar.sea_level_pressure_mb,
      elevationM: elevationOf(metar),
      rawText: metar.raw_text,
    });
    return featuresOf(point, properties, report);
  });
}
