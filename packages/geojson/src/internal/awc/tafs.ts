import type { Forecast, Response, TAF } from "@avwx-ts/awc/taf";
import type { FeatureCollection, Point } from "geojson";

import type { TafProperties, ToGeoJsonOptions, WindShear } from "../../types.js";
import { collectionOf, featuresOf, type Report } from "../collection.js";
import { defined, filled, some } from "../defined.js";
import { elevationOf, pointOf } from "./point.js";
import { surfaceWeather } from "./surface-weather.js";

function windShearOf(forecast: Forecast): WindShear | undefined {
  const shear = defined({
    heightFtAgl: forecast.wind_shear_hgt_ft_agl,
    directionDeg: forecast.wind_shear_dir_degrees,
    speedKt: forecast.wind_shear_speed_kt,
  });
  return Object.keys(shear).length === 0 ? undefined : shear;
}

function propertiesOf(taf: TAF, forecast: Forecast, report: Report): TafProperties {
  return defined({
    product: "taf" as const,
    stationId: taf.station_id,
    issuedAt: taf.issue_time,
    validFrom: forecast.fcst_time_from,
    validTo: forecast.fcst_time_to,
    tafValidFrom: taf.valid_time_from,
    tafValidTo: taf.valid_time_to,
    change: filled(forecast.change_indicator),
    changeCompleteAt: forecast.time_becoming,
    probabilityPercent: forecast.probability,
    ...surfaceWeather(forecast, taf.raw_text, report),
    windShear: windShearOf(forecast),
    turbulence: some(
      forecast.turbulence_condition?.map((layer) =>
        defined({
          intensity: filled(layer.turbulence_intensity),
          baseFtAgl: layer.turbulence_min_alt_ft_agl,
          topFtAgl: layer.turbulence_max_alt_ft_agl,
        }),
      ),
    ),
    icing: some(
      forecast.icing_condition?.map((layer) =>
        defined({
          intensity: filled(layer.icing_intensity),
          baseFtAgl: layer.icing_min_alt_ft_agl,
          topFtAgl: layer.icing_max_alt_ft_agl,
        }),
      ),
    ),
    elevationM: elevationOf(taf),
    rawText: taf.raw_text,
  });
}

/**
 * Converts TAFs to a point for each of their periods, with the times from which and until which it is
 * valid. Periods are not merged: one with a `change` other than `FM` only has what changes.
 *
 * @param response - What `parseTafs` of `@avwx-ts/awc-parser/taf` gives.
 * @param options - What happens with what is left out.
 * @returns The features, in the order of the document. A TAF without a position is left out.
 */
export function tafsToGeoJson(
  response: Response,
  options: ToGeoJsonOptions = {},
): FeatureCollection<Point, TafProperties> {
  return collectionOf(response.data.TAF, "data.TAF", options, (taf, report) => {
    const point = pointOf(taf);
    if (point === undefined) {
      report("has no position");
      return [];
    }
    return (taf.forecast ?? []).flatMap((forecast, index) => {
      const reportAt: Report = (message, at = "") => report(message, `.forecast[${index}]${at}`);
      return featuresOf(point, propertiesOf(taf, forecast, reportAt), report);
    });
  });
}
