import type { Box, Places, RequestOptions } from "../types.js";

/** The parameters of a request, in order. One that is `undefined` is left out. */
type Query = Readonly<Record<string, string | number | undefined>>;

const AWC = "https://aviationweather.gov";

/** `path` on the server of the options. */
export function urlOf(path: string, { base = AWC }: RequestOptions = {}): string {
  return `${(typeof base === "string" ? base : base.href).replace(/\/+$/, "")}${path}`;
}

/** `value` escaped, apart from what AWC has in names, lists and times, which stays readable. */
const escaped = (value: string | number): string =>
  encodeURIComponent(value).replace(/%(?:2C|3A|40)/g, decodeURIComponent);

/** The URL of an endpoint of the API, which answers with XML. */
export function apiUrl(endpoint: string, query: Query, options?: RequestOptions): string {
  const parameters = Object.entries({ ...query, format: "xml" }).flatMap(([name, value]) =>
    value === undefined ? [] : [`${name}=${escaped(value)}`],
  );
  return `${urlOf(`/api/data/${endpoint}`, options)}?${parameters.join("&")}`;
}

const down = (degrees: number): number => Math.floor(degrees * 1000) / 1000;
const up = (degrees: number): number => Math.ceil(degrees * 1000) / 1000;

/** `box` for AWC, with south first. It takes three decimals, so the box grows to the next. */
export function boxQuery({ west, south, east, north }: Box): string {
  return [down(south), down(west), up(north), up(east)].join(",");
}

/** The parameters for `places`. */
export function placesQuery({ ids, box }: Places): Query {
  return ids === undefined ? { bbox: boxQuery(box) } : { ids: ids.join(",") };
}

/** `date` as AWC wants it, without milliseconds. */
export function dateQuery(date: Date | undefined): string | undefined {
  return date?.toISOString().replace(/\.\d+Z$/, "Z");
}
