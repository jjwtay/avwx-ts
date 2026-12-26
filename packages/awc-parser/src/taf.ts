/** Parses and builds the TAFs of the Aviation Weather Center. */
import type { Response } from "@avwx-ts/awc/taf";
import type { XmlAdapter } from "@xmlez/adapter";

import { buildResponse, parseResponse } from "./generated/taf.xml.js";
import { readResponse } from "./internal/read-response.js";
import type { ParseOptions } from "./types.js";

/**
 * Parses TAFs of the Aviation Weather Center: an answer of its API, or a cache file.
 *
 * @param xml - The document. AWC answers with status 204 and no document when it has nothing.
 * @param adapter - Parses the XML, such as `saxAdapter` from `@xmlez/adapter-sax`.
 * @param options - What happens with content that cannot be read; see {@link ParseOptions}.
 * @returns The response, with the reports in `data.TAF`, which is not there when there are none.
 * @throws `AwcError` when AWC answers with an error; `XmlDataError` from `@xmlez/adapter` when it is
 * another document, and with `errors: "throw"` also when content does not fit the types; and what the
 * adapter throws when `xml` is not well-formed.
 *
 * @example
 * ```ts
 * import { parseTafs } from "@avwx-ts/awc-parser/taf";
 * import { saxAdapter } from "@xmlez/adapter-sax";
 *
 * const { data } = parseTafs(xml, saxAdapter);
 * data.TAF?.map((taf) => taf.raw_text);
 * ```
 */
export function parseTafs(xml: string, adapter: XmlAdapter, options?: ParseOptions): Response {
  return readResponse(parseResponse, xml, adapter, options);
}

/**
 * Writes a response as XML, with the elements in the order of the schema.
 *
 * @param response - What {@link parseTafs} gives.
 * @param adapter - Serializes the XML, such as `saxAdapter` from `@xmlez/adapter-sax`.
 * @returns The XML, without an XML declaration.
 */
export function buildTafs(response: Response, adapter: XmlAdapter): string {
  return buildResponse(response, adapter);
}
