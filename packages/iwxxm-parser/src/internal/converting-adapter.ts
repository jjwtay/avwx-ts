import {
  createElement,
  getAttributes,
  getChildren,
  getTagName,
  replaceElements,
  type XmlAdapter,
  type XmlDocument,
  type XmlElement,
  type XmlReplacement,
} from "@xmlez/adapter";

import { IWXXM } from "./namespaces.js";
import { convertAshAdvisory, convertAshStatus } from "./older-versions/ash-advisory.js";
import { OLDER_VERSIONS } from "./older-versions/names.js";
import { convertSigmet } from "./older-versions/sigmet.js";
import { convertLocation, convertSpaceWeather } from "./older-versions/space-weather.js";
import { isElement } from "./repairs/nodes.js";

const CONVERSIONS: Readonly<Record<string, XmlReplacement>> = Object.fromEntries(
  [...OLDER_VERSIONS.keys()].flatMap((namespace) =>
    Object.entries({
      SIGMET: convertSigmet,
      SpaceWeatherAdvisory: convertSpaceWeather,
      TropicalCycloneSIGMET: convertSigmet,
      VolcanicAshAdvisory: convertAshAdvisory,
      VolcanicAshObservedOrEstimatedConditions: convertAshStatus,
      VolcanicAshSIGMET: convertSigmet,
      locationIndicator: convertLocation,
    }).map(([name, convert]) => [`{${namespace}}${name}`, convert]),
  ),
);

const isDeclaration = ([name, value]: readonly [string, string]): boolean =>
  /^xmlns(?::|$)/.test(name) && OLDER_VERSIONS.has(value);

/** `element` with the namespace of 2025-2 in the place of the older ones. */
const moved = (element: XmlElement): XmlElement =>
  createElement(
    getTagName(element),
    Object.fromEntries(
      Object.entries(getAttributes(element)).map((attribute) =>
        isDeclaration(attribute) ? [attribute[0], IWXXM] : attribute,
      ),
    ),
    getChildren(element).map((node) => (isElement(node) ? moved(node) : node)),
  );

/**
 * `document` with what is of an older version of IWXXM as 2025-2 has it. It is the same object when
 * `xml`, the text of it, does not name such a version: looking there is faster than at all elements.
 */
export const convertOlder = (document: XmlDocument, xml: string): XmlDocument =>
  [...OLDER_VERSIONS.keys()].some((namespace) => xml.includes(namespace))
    ? [moved(replaceElements(document, CONVERSIONS)[0])]
    : document;

/**
 * Makes an adapter that converts what is of IWXXM 3.0, 2021-2 or 2023-1 to 2025-2, for the functions of
 * `@avwx-ts/iwxxm-parser/elements`. `parseIwxxm` does this itself. Most is the same in all of them. What
 * differs:
 *
 * - Advisories for volcanic ash: the elevation of the summit is that of the source, and ash that is
 *   `IDENTIFIABLE` is `PROVIDED`.
 * - Advisories for space weather: each phenomenon, such as `HF_COM_MOD`, is an effect, and its intensity
 *   is with the regions. The location `DAYLIGHT_SIDE` is `DAYSIDE`.
 * - SIGMET of 3.0: an analysis and the forecast for the same cyclone or volcano are together, and so are
 *   a single analysis and a single forecast. The position of a cyclone is with each area.
 *
 * What 2025-2 has no place for is left as it is. The parse functions leave it out, and tell `onReport`:
 *
 * - the state of the runways in a METAR or SPECI, and the color code in an advisory for volcanic ash,
 * - the intensity of space weather without regions, or when the phenomena do not have the same one. Then
 *   the regions are left out too, since nothing says which intensity they have,
 * - which one is meant when a SIGMET of 3.0 is about two cyclones or volcanoes,
 * - what is observed in an advisory for a tropical cyclone of 3.0, which does not say how the intensity
 *   changes. 2025-2 needs that.
 *
 * To repair documents of the Aviation Weather Center too, give it the adapter of `repairingAdapter`. The
 * repairs are for what AWC sends in 2025-2, and are not made to older reports.
 *
 * @param adapter - Parses the XML, such as `saxAdapter` from `@xmlez/adapter-sax`.
 * @returns An adapter that parses with `adapter`, and serializes as it does.
 *
 * @example
 * ```ts
 * import { convertingAdapter, parseVolcanicAshAdvisory } from "@avwx-ts/iwxxm-parser/elements";
 * import { saxAdapter } from "@xmlez/adapter-sax";
 *
 * const advisory = parseVolcanicAshAdvisory(xml, convertingAdapter(saxAdapter));
 * ```
 */
export function convertingAdapter(adapter: XmlAdapter): XmlAdapter {
  return {
    parse: (xml) => convertOlder(adapter.parse(xml), xml),
    serialize: (document) => adapter.serialize(document),
  };
}
