/** Parses and builds the G-AIRMETs of the Aviation Weather Center. */
import type { Response } from "@avwx-ts/awc/gairmet";
import type { XmlAdapter } from "@xmlez/adapter";

import { buildResponse, parseResponse } from "./generated/gairmet.xml.js";
import { readResponse } from "./internal/read-response.js";
import type { ParseOptions } from "./types.js";

/**
 * Parses G-AIRMETs of the Aviation Weather Center: an answer of its API, or a cache file.
 *
 * Altitudes are text, as AWC writes them: also `SFC`, `FZL`, and `null00` where there is none.
 *
 * @param xml - The document. AWC answers with status 204 and no document when it has nothing.
 * @param adapter - Parses the XML, such as `saxAdapter` from `@xmlez/adapter-sax`.
 * @param options - What happens with content that cannot be read; see {@link ParseOptions}.
 * @returns The response, with the reports in `data.GAIRMET`, which is not there when there are none.
 * @throws `AwcError` when AWC answers with an error; `XmlDataError` from `@xmlez/adapter` when it is
 * another document, and with `errors: "throw"` also when content does not fit the types; and what the
 * adapter throws when `xml` is not well-formed.
 *
 * @example
 * ```ts
 * import { parseGairmets } from "@avwx-ts/awc-parser/gairmet";
 * import { saxAdapter } from "@xmlez/adapter-sax";
 *
 * const { data } = parseGairmets(xml, saxAdapter);
 * data.GAIRMET?.map((gairmet) => gairmet.hazard.type);
 * ```
 */
export function parseGairmets(xml: string, adapter: XmlAdapter, options?: ParseOptions): Response {
  return readResponse(parseResponse, xml, adapter, options);
}

/**
 * Writes a response as XML, with the elements in the order of the schema.
 *
 * @param response - What {@link parseGairmets} gives.
 * @param adapter - Serializes the XML, such as `saxAdapter` from `@xmlez/adapter-sax`.
 * @returns The XML, without an XML declaration.
 */
export function buildGairmets(response: Response, adapter: XmlAdapter): string {
  return buildResponse(response, adapter);
}
