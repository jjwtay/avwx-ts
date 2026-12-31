/**
 * Public API entry point for the types of @avwx-ts/geojson, which every format shares. Re-exports only.
 *
 * Each format has an entry point with its functions, `@avwx-ts/geojson/awc` and
 * `@avwx-ts/geojson/iwxxm`.
 */
export type {
  Advisory,
  AirmetProperties,
  Altitude,
  Clouds,
  ForecastLayer,
  GairmetProperties,
  HazardArea,
  MetarProperties,
  PirepProperties,
  ReportedClouds,
  ReportedIcing,
  ReportedLayer,
  ReportedTurbulence,
  SigmetProperties,
  SignificantWeatherProperties,
  SpaceWeatherAdvisoryProperties,
  StationProperties,
  SurfaceWeather,
  TafProperties,
  ToGeoJsonOptions,
  ToGeoJsonReport,
  TropicalCycloneAdvisoryProperties,
  VolcanicAshAdvisoryProperties,
  VolcanicAshConcentrationProperties,
  VolcanicFeature,
  VolcanoObservatoryNoticeProperties,
  Wind,
  WindShear,
} from "./types.js";
