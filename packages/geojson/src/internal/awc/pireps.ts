import type { AircraftReport, Response } from "@avwx-ts/awc/pirep";
import type { FeatureCollection, Point } from "geojson";

import type { PirepProperties, ToGeoJsonOptions } from "../../types.js";
import { collectionOf, featuresOf } from "../collection.js";
import { defined, filled, some } from "../defined.js";
import { pointOf } from "./point.js";

function propertiesOf(report: AircraftReport): PirepProperties {
  const isUrgent = report.report_type?.startsWith("Urgent ") ?? false;
  return defined({
    product: "pirep" as const,
    observedAt: report.observation_time,
    reportType: report.report_type?.replace(/^Urgent /, ""),
    isUrgent: isUrgent ? (true as const) : undefined,
    aircraftType: filled(report.aircraft_ref),
    // It is 0 for `FLDURD`, during a descent, `FLDURC` and `FLUNKN`.
    altitudeFtMsl: report.altitude_ft_msl === 0 ? undefined : report.altitude_ft_msl,
    temperatureC: report.temp_c,
    windDirectionDeg: report.wind_dir_degrees,
    windSpeedKt: report.wind_speed_kt,
    visibilitySm: report.visibility_statute_mi,
    weather: filled(report.wx_string),
    clouds: some(
      report.sky_condition?.map((layer) =>
        defined({
          cover: filled(layer.sky_cover),
          baseFtMsl: layer.cloud_base_ft_msl,
          topFtMsl: layer.cloud_top_ft_msl,
        }),
      ),
    ),
    turbulence: some(
      report.turbulence_condition?.map((layer) =>
        defined({
          intensity: filled(layer.turbulence_intensity),
          type: filled(layer.turbulence_type),
          frequency: filled(layer.turbulence_freq),
          baseFtMsl: layer.turbulence_base_ft_msl,
          topFtMsl: layer.turbulence_top_ft_msl,
        }),
      ),
    ),
    icing: some(
      report.icing_condition?.map((layer) =>
        defined({
          intensity: filled(layer.icing_intensity),
          type: filled(layer.icing_type),
          baseFtMsl: layer.icing_base_ft_msl,
          topFtMsl: layer.icing_top_ft_msl,
        }),
      ),
    ),
    positionIsDoubtful:
      report.quality_control_flags?.bad_location === "TRUE" ? (true as const) : undefined,
    rawText: report.raw_text,
  });
}

/**
 * Converts reports of aircraft, PIREPs and AIREPs, to a point each. The altitude is a property,
 * and not in the point, since GeoJSON has it in meters.
 *
 * @param response - What `parsePireps` of `@avwx-ts/awc-parser/pirep` gives.
 * @param options - What happens with reports that are left out.
 * @returns The features, in the order of the document. One without a position is left out.
 */
export function pirepsToGeoJson(
  response: Response,
  options: ToGeoJsonOptions = {},
): FeatureCollection<Point, PirepProperties> {
  return collectionOf(
    response.data.AircraftReport,
    "data.AircraftReport",
    options,
    (aircraftReport, report) =>
      featuresOf(pointOf(aircraftReport), propertiesOf(aircraftReport), report),
  );
}
