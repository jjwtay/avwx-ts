/** What is generated: a types module and a parser module for each product of AWC, and for IWXXM. */
import type { CodegenOptions } from "@xmlez/xsd-codegen";

import type { Correction } from "./corrections.ts";
import type { ImportedSchema } from "./entry-schema.ts";
import { GAIRMET_CORRECTIONS } from "./gairmet-corrections.ts";

/** A schema to generate types and a parser from. */
export interface GenerateTarget {
  /** What `npm run generate` can be given to generate only this. */
  readonly name: string;
  /**
   * The URL of the schema, which is read from `schemas/`, or the schemas that are generated together.
   * See `downloaded-schemas.ts` for those that are not in `schemas/`.
   */
  readonly schema: string | readonly ImportedSchema[];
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
  /** How the types are made. */
  readonly options?: Pick<CodegenOptions, "kindNames" | "nilAttributes">;
}

function target(
  product: string,
  schema: string,
  corrections: readonly Correction[] = [],
): GenerateTarget {
  return {
    name: product,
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

/** Kinds for the elements of a namespace that have the name of one of another, and can be in its place. */
const kindNames = (
  prefix: string,
  namespace: string,
  names: readonly string[],
): Readonly<Record<string, string>> =>
  Object.fromEntries(names.map((name) => [`{${namespace}}${name}`, `${prefix}:${name}`]));

const IWXXM: GenerateTarget = {
  name: "iwxxm",
  schema: [
    {
      namespace: "http://def.wmo.int/collect/2014",
      location: "http://schemas.wmo.int/collect/1.2/collect.xsd",
    },
    {
      namespace: "http://icao.int/iwxxm/2025-2",
      location: "http://schemas.wmo.int/iwxxm/2025-2/iwxxm.xsd",
    },
  ],
  types: "packages/iwxxm/src/generated/iwxxm.ts",
  typesPackage: "@avwx-ts/iwxxm",
  parser: "packages/iwxxm-parser/src/generated/iwxxm.xml.ts",
  corrections: [
    {
      location: "http://schemas.wmo.int/iwxxm/2025-2/sigmet.xsd",
      find: '<attribute use="required" name="timeIndicator"',
      replace: '<attribute name="timeIndicator"',
      reason: "the SIGMETs of the United States do not say whether they are observed or forecast",
    },
  ],
  // GML 3.2 deprecates it, and IWXXM does not use it.
  knownWarnings: [
    'complexType "GenericMetaDataType": mixed content in an extension is not supported; text between child elements is not modelled',
  ],
  options: {
    kindNames: {
      ...kindNames("aixm", "http://www.aixm.aero/schema/5.1.1", [
        "Point",
        "Curve",
        "Surface",
        "ElevatedPoint",
        "ElevatedCurve",
        "ElevatedSurface",
      ]),
      ...kindNames("metce", "http://def.wmo.int/metce/2013", [
        "RangeBounds",
        "TropicalCyclone",
        "Volcano",
      ]),
    },
    // Why a value is missing matters: nothing significant is not the same as unknown.
    nilAttributes: "keep",
  },
};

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
  IWXXM,
];

/** The targets called `names`, or all of them when there are none. Throws on a name no target has. */
export function selectTargets(names: readonly string[]): readonly GenerateTarget[] {
  const all = TARGETS.map(({ name }) => name);
  const unknown = names.find((name) => !all.includes(name));
  if (unknown !== undefined) {
    throw new Error(`Unknown target "${unknown}": expected one of ${all.join(", ")}`);
  }
  return names.length === 0 ? TARGETS : TARGETS.filter(({ name }) => names.includes(name));
}
