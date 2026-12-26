/**
 * Public API entry point for the types of @avwx-ts/geojson, which every format shares. Re-exports only.
 *
 * Each format has an entry point with its functions, such as `@avwx-ts/geojson/awc`.
 */
export type {
  Altitude,
  Clouds,
  ForecastLayer,
  GairmetProperties,
  MetarProperties,
  PirepProperties,
  ReportedClouds,
  ReportedIcing,
  ReportedLayer,
  ReportedTurbulence,
  SigmetProperties,
  StationProperties,
  SurfaceWeather,
  TafProperties,
  ToGeoJsonOptions,
  ToGeoJsonReport,
  Wind,
  WindShear,
} from "./types.js";
