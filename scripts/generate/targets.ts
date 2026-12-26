/** What is generated: a types module and a parser module for each product of AWC. */
import type { Correction } from "./corrections.ts";
import { GAIRMET_CORRECTIONS } from "./gairmet-corrections.ts";

/** A schema to generate types and a parser from. */
export interface GenerateTarget {
  /** The URL of the schema, which is read from `schemas/`. */
  readonly schema: string;
  /** Where the types are written, relative to the repository root. */
  readonly types: string;
  /** The entry point that has the types. */
  readonly typesPackage: string;
  /** Where the parser is written, relative to the repository root. */
  readonly parser: string;
  /** What is changed in the schema first. */
  readonly corrections: readonly Correction[];
  /** The warnings of the schema that are accepted; see `warnings.ts`. */
  readonly knownWarnings: readonly string[];
}

function target(
  product: string,
  schema: string,
  corrections: readonly Correction[] = [],
): GenerateTarget {
  return {
    schema: `https://aviationweather.gov/data/schema/${schema}.xsd`,
    types: `packages/awc/src/generated/${product}.ts`,
    typesPackage: `@avwx-ts/awc/${product}`,
    parser: `packages/awc-parser/src/generated/${product}.xml.ts`,
    corrections,
    knownWarnings: [],
  };
}

const optional = (name: string, find: string, reason: string): Correction => ({
  find,
  replace: `<xsd:element ref="${name}" minOccurs="0" />`,
  reason,
});

/** AWC seems to leave out a zero: of 9,968 stations none had one, and Greenwich has no longitude. */
const NO_ZERO = "stations on the equator or the prime meridian come without the coordinate";

export const TARGETS: readonly GenerateTarget[] = [
  target("metar", "metar2_0"),
  target("taf", "taf2_0"),
  target("pirep", "aircraftreport2_0", [
    optional("wx_string", '<xsd:element ref="wx_string"/>', "nearly no report has it"),
  ]),
  target("sigmet", "sigmet1_1"),
  target("gairmet", "gairmet2_0", GAIRMET_CORRECTIONS),
  target("station", "station2_0", [
    optional("icao_id", '<xsd:element ref="icao_id" />', "one station in ten has none"),
    optional("latitude", '<xsd:element ref="latitude" />', NO_ZERO),
    optional("longitude", '<xsd:element ref="longitude" />', NO_ZERO),
    optional("site", '<xsd:element ref="site" />', "NCPL has none"),
  ]),
];
