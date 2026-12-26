import type { Product, RequestOptions } from "../types.js";
import { urlOf } from "./url.js";

const FILES: Readonly<Record<Product, string>> = {
  metar: "metars",
  taf: "tafs",
  pirep: "aircraftreports",
  sigmet: "sigmets",
  gairmet: "gairmets",
  station: "stations",
};

/**
 * The URL of the file with all current reports of a product, which AWC asks to use in place of
 * many requests. It writes the stations once a day, and the others once a minute.
 *
 * @param product - What the file has.
 * @param options - The server, when it is another.
 * @returns The URL. The file is XML compressed with gzip, which `fetch` does not undo by itself: see
 * `DecompressionStream`.
 *
 * @example
 * ```ts
 * import { getCacheUrl } from "@avwx-ts/request";
 *
 * const { body } = await fetch(getCacheUrl("metar"));
 * const xml = await new Response(body?.pipeThrough(new DecompressionStream("gzip"))).text();
 * ```
 */
export function getCacheUrl(product: Product, options?: RequestOptions): string {
  return urlOf(`/data/cache/${FILES[product]}.cache.xml.gz`, options);
}
