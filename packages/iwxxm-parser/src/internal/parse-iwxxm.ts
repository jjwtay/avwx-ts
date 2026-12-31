import type { IwxxmDocument, IwxxmReport } from "@avwx-ts/iwxxm";
import { type XmlAdapter, XmlDataError, type XmlReadOptions } from "@xmlez/adapter";

import {
  parseAIRMET,
  parseMETAR,
  parseMeteorologicalBulletin,
  parseQuantitativeVolcanicAshConcentrationInformation,
  parseSIGMET,
  parseSPECI,
  parseSpaceWeatherAdvisory,
  parseTAF,
  parseTropicalCycloneAdvisory,
  parseTropicalCycloneSIGMET,
  parseVolcanicAshAdvisory,
  parseVolcanicAshSIGMET,
  parseVolcanoObservatoryNoticeForAviation,
  parseWAFSSignificantWeatherForecast,
} from "../generated/iwxxm.xml.js";
import type { ParseOptions } from "../types.js";
import { COLLECT, IWXXM } from "./namespaces.js";
import { parsedAdapter } from "./parsed-adapter.js";
import { withRawTexts } from "./raw-texts.js";
import { repairingAdapter } from "./repairing-adapter.js";
import { rootName } from "./root-name.js";

type Parse = (xml: string, adapter: XmlAdapter, options: XmlReadOptions) => IwxxmReport;

const PARSERS: Readonly<Record<IwxxmReport["kind"], Parse>> = {
  AIRMET: parseAIRMET,
  METAR: parseMETAR,
  QuantitativeVolcanicAshConcentrationInformation:
    parseQuantitativeVolcanicAshConcentrationInformation,
  SIGMET: parseSIGMET,
  SPECI: parseSPECI,
  SpaceWeatherAdvisory: parseSpaceWeatherAdvisory,
  TAF: parseTAF,
  TropicalCycloneAdvisory: parseTropicalCycloneAdvisory,
  TropicalCycloneSIGMET: parseTropicalCycloneSIGMET,
  VolcanicAshAdvisory: parseVolcanicAshAdvisory,
  VolcanicAshSIGMET: parseVolcanicAshSIGMET,
  VolcanoObservatoryNoticeForAviation: parseVolcanoObservatoryNoticeForAviation,
  WAFSSignificantWeatherForecast: parseWAFSSignificantWeatherForecast,
};

const PARSER_BY_ROOT: ReadonlyMap<string, Parse> = new Map(
  Object.entries(PARSERS).map(([kind, parse]) => [`{${IWXXM}}${kind}`, parse]),
);

const KINDS = Object.keys(PARSERS);

const isReport = (feature: { readonly kind: string }): feature is IwxxmReport =>
  Object.hasOwn(PARSERS, feature.kind);

/** The options of the generated parsers. Without an `onReport` they make no reports, which is faster. */
function readOptions({ errors = "report", onReport }: ParseOptions): XmlReadOptions {
  return onReport === undefined
    ? { errors: errors === "report" ? "ignore" : errors }
    : { errors, onReport };
}

/**
 * Parses a document of IWXXM 2025-2: a bulletin, or a report on its own. It also reads those of the
 * Aviation Weather Center that are not as the schemas have them; `repairingAdapter` of
 * `@avwx-ts/iwxxm-parser/elements` says what is different in them.
 *
 * It has the code for every kind of report. When only one is needed, such as `parseMETAR` of
 * `@avwx-ts/iwxxm-parser/elements`, that function alone is much smaller.
 *
 * @param xml - The document.
 * @param adapter - Parses the XML, such as `saxAdapter` from `@xmlez/adapter-sax`.
 * @param options - What happens with content that cannot be read; see {@link ParseOptions}.
 * @returns The reports, and the identifier of the bulletin. Those of the Aviation Weather Center have
 * their raw text, unless one of the reports could not be read. The build functions do not write it.
 * @throws `XmlDataError` from `@xmlez/adapter` when it is another document or another version of IWXXM,
 * and with `errors: "throw"` also when content does not fit the types; and what the adapter throws when
 * `xml` is not well-formed.
 *
 * @example
 * ```ts
 * import { parseIwxxm } from "@avwx-ts/iwxxm-parser";
 * import { saxAdapter } from "@xmlez/adapter-sax";
 *
 * const { reports } = parseIwxxm(xml, saxAdapter);
 * reports.filter((report) => report.kind === "METAR");
 * ```
 */
export function parseIwxxm(
  xml: string,
  adapter: XmlAdapter,
  options: ParseOptions = {},
): IwxxmDocument {
  const document = (options.repairs === false ? adapter : repairingAdapter(adapter)).parse(xml);
  const parsed = parsedAdapter(adapter, document);
  const root = rootName(document[0]);
  const parse = PARSER_BY_ROOT.get(root);
  if (parse !== undefined) {
    return { reports: withRawTexts([parse(xml, parsed, readOptions(options))], xml, KINDS) };
  }
  if (root !== `{${COLLECT}}MeteorologicalBulletin`) {
    throw new XmlDataError("/", `expected a bulletin or a report of <${IWXXM}>, got <${root}>`);
  }
  const bulletin = parseMeteorologicalBulletin(xml, parsed, readOptions(options));
  const features = bulletin.meteorologicalInformation.flatMap(
    ({ AbstractFeature: feature }, index): IwxxmReport[] => {
      if (isReport(feature)) {
        return [feature];
      }
      options.onReport?.({
        reason: "unknownElement",
        path: `/MeteorologicalBulletin/meteorologicalInformation[${index}]/${feature.kind}`,
        name: feature.kind,
        message: "not a report of IWXXM",
      });
      return [];
    },
  );
  const reports = withRawTexts(features, xml, KINDS);
  const { bulletinIdentifier } = bulletin;
  return bulletinIdentifier === "" ? { reports } : { bulletinIdentifier, reports };
}
