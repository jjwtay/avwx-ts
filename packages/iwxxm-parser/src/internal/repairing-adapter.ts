import { replaceElements, type XmlAdapter, type XmlReplacement } from "@xmlez/adapter";

import { COLLECT, IWXXM } from "./namespaces.js";
import { repairBulletin } from "./repairs/bulletin.js";
import { repairMetar } from "./repairs/metar.js";
import { repairSigmet } from "./repairs/sigmet.js";
import { repairTaf, splitLayers } from "./repairs/taf.js";

const REPAIRS: Readonly<Record<string, XmlReplacement>> = {
  [`{${IWXXM}}AerodromeCloudForecast`]: splitLayers,
  [`{${IWXXM}}METAR`]: repairMetar,
  [`{${IWXXM}}SPECI`]: repairMetar,
  [`{${IWXXM}}TAF`]: repairTaf,
  [`{${IWXXM}}SIGMET`]: repairSigmet,
  [`{${COLLECT}}MeteorologicalBulletin`]: repairBulletin,
};

/**
 * Makes an adapter that repairs what the Aviation Weather Center does not write as the schemas have it,
 * for the functions of `@avwx-ts/iwxxm-parser/elements`. `parseIwxxm` does this itself.
 *
 * In any document, several cloud layers in one `<layer>`, and several reports in one
 * `<meteorologicalInformation>` or in none, get one each, and a bulletin without an identifier gets an
 * empty one. All other repairs are only made to reports that AWC translated:
 *
 * - METAR and SPECI: the position of the airport has its longitude first, and is turned round, unless
 *   the second number is more than 90. A wind from 0 degrees that is not calm is from changing
 *   directions. The vertical visibility is taken out of the `<base>` that it is in. A wind, temperature
 *   or pressure that is empty or not there has the reason `missing`.
 * - TAF: a visibility without an operator is a hundred times too large. It is divided, or left out when
 *   it is 11,000 or less, which can be right once AWC corrects this.
 * - SIGMET: a time next to its `<TimeInstant>` is put in it, a limit without a unit is in feet, a
 *   missing unit of the air traffic services has the reason `missing`, and an object of AIXM without a
 *   `gml:id` gets `none`, which several can have.
 *
 * What AWC leaves out stays unknown, such as that the sky is clear in a METAR, cumulonimbus in a TAF,
 * and that a probability is 40 and not 30. Its own XML has all that: see `@avwx-ts/awc-parser`.
 *
 * @param adapter - Parses the XML, such as `saxAdapter` from `@xmlez/adapter-sax`.
 * @returns An adapter that parses with `adapter`, and serializes as it does.
 *
 * @example
 * ```ts
 * import { parseTAF, repairingAdapter } from "@avwx-ts/iwxxm-parser/elements";
 * import { saxAdapter } from "@xmlez/adapter-sax";
 *
 * const taf = parseTAF(xml, repairingAdapter(saxAdapter));
 * ```
 */
export function repairingAdapter(adapter: XmlAdapter): XmlAdapter {
  return {
    parse: (xml) => replaceElements(adapter.parse(xml), REPAIRS),
    serialize: (document) => adapter.serialize(document),
  };
}
