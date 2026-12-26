import type {
  GetGairmetOptions,
  GetMetarOptions,
  GetPirepOptions,
  GetSigmetOptions,
  GetStationOptions,
  GetTafOptions,
} from "../types.js";
import { apiUrl, boxQuery, dateQuery, placesQuery } from "./url.js";

/**
 * The URL of METARs. AWC gives at most 400 reports: use {@link getCacheUrl} for more.
 *
 * @param options - Which stations, and when.
 * @returns The URL, for `fetch`. Its answer is for `parseMetars` of `@avwx-ts/awc-parser/metar`.
 *
 * @example
 * ```ts
 * import { getMetarUrl } from "@avwx-ts/request";
 *
 * getMetarUrl({ ids: ["KJFK", "EGLL"] });
 * // "https://aviationweather.gov/api/data/metar?ids=KJFK,EGLL&format=xml"
 * ```
 */
export function getMetarUrl(options: GetMetarOptions): string {
  const { hours, date } = options;
  return apiUrl("metar", { ...placesQuery(options), hours, date: dateQuery(date) }, options);
}

/**
 * The URL of TAFs. AWC gives at most 400: use {@link getCacheUrl} for more.
 *
 * @param options - Which stations, and when.
 * @returns The URL, for `fetch`. Its answer is for `parseTafs` of `@avwx-ts/awc-parser/taf`.
 */
export function getTafUrl(options: GetTafOptions): string {
  const { time, date } = options;
  return apiUrl("taf", { ...placesQuery(options), time, date: dateQuery(date) }, options);
}

/**
 * The URL of PIREPs and AIREPs. AWC gives at most 400: use {@link getCacheUrl} for more.
 *
 * @param options - Where, when, and how intense.
 * @returns The URL, for `fetch`. Its answer is for `parsePireps` of `@avwx-ts/awc-parser/pirep`.
 */
export function getPirepUrl(options: GetPirepOptions): string {
  const { box, id, distance, age, intensity, date } = options;
  const bbox = box === undefined ? undefined : boxQuery(box);
  const query = { bbox, id, distance, age, inten: intensity, date: dateQuery(date) };
  return apiUrl("pirep", query, options);
}

/**
 * The URL of SIGMETs, those of the United States and of all other countries.
 *
 * @param options - Which hazard, and when.
 * @returns The URL, for `fetch`. Its answer is for `parseSigmets` of `@avwx-ts/awc-parser/sigmet`.
 */
export function getSigmetUrl(options: GetSigmetOptions = {}): string {
  return apiUrl("sigmet", { hazard: options.hazard, date: dateQuery(options.date) }, options);
}

/**
 * The URL of G-AIRMETs, which cover the 48 contiguous United States.
 *
 * @param options - Which product, hazard and hour of the forecast, and when.
 * @returns The URL, for `fetch`. Its answer is for `parseGairmets` of `@avwx-ts/awc-parser/gairmet`.
 */
export function getGairmetUrl(options: GetGairmetOptions = {}): string {
  const { product, hazard, forecastHour, date } = options;
  return apiUrl("gairmet", { product, hazard, fore: forecastHour, date: dateQuery(date) }, options);
}

/**
 * The URL of stations. AWC gives at most 400: use {@link getCacheUrl} for more.
 *
 * @param options - Which stations.
 * @returns The URL, for `fetch`. Its answer is for `parseStations` of `@avwx-ts/awc-parser/station`.
 */
export function getStationUrl(options: GetStationOptions): string {
  return apiUrl("stationinfo", placesQuery(options), options);
}
