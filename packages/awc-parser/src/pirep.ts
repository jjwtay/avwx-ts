/** Parses and builds the PIREPs and AIREPs of the Aviation Weather Center. */
import type { Response } from "@avwx-ts/awc/pirep";
import type { XmlAdapter } from "@xmlez/adapter";

import { buildResponse, parseResponse } from "./generated/pirep.xml.js";
import { readResponse } from "./internal/read-response.js";
import type { ParseOptions } from "./types.js";

/**
 * Parses PIREPs and AIREPs of the Aviation Weather Center: an answer of its API, or a cache file.
 *
 * @param xml - The document. AWC answers with status 204 and no document when it has nothing.
 * @param adapter - Parses the XML, such as `saxAdapter` from `@xmlez/adapter-sax`.
 * @param options - What happens with content that cannot be read; see {@link ParseOptions}.
 * @returns The response, with the reports in `data.AircraftReport`, which is not there when there are none.
 * @throws `AwcError` when AWC answers with an error; `XmlDataError` from `@xmlez/adapter` when it is
 * another document, and with `errors: "throw"` also when content does not fit the types; and what the
 * adapter throws when `xml` is not well-formed.
 *
 * @example
 * ```ts
 * import { parsePireps } from "@avwx-ts/awc-parser/pirep";
 * import { saxAdapter } from "@xmlez/adapter-sax";
 *
 * const { data } = parsePireps(xml, saxAdapter);
 * data.AircraftReport?.map((report) => report.raw_text);
 * ```
 */
export function parsePireps(xml: string, adapter: XmlAdapter, options?: ParseOptions): Response {
  return readResponse(parseResponse, xml, adapter, options);
}

/**
 * Writes a response as XML, with the elements in the order of the schema.
 *
 * @param response - What {@link parsePireps} gives.
 * @param adapter - Serializes the XML, such as `saxAdapter` from `@xmlez/adapter-sax`.
 * @returns The XML, without an XML declaration.
 */
export function buildPireps(response: Response, adapter: XmlAdapter): string {
  return buildResponse(response, adapter);
}
