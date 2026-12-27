/** Which packages the site documents, and where their source is linked. */
import type { ApiExport, ApiPackageEntry } from "./model.ts";
import { isGenerated } from "./undocumented.ts";

const PRODUCTS = {
  metar: "METARs",
  taf: "TAFs",
  pirep: "PIREPs",
  sigmet: "SIGMETs",
  gairmet: "G-AIRMETs",
  station: "stations",
};

/** The entry points of `@avwx-ts/<name>` for each product, with a description by `describe`. */
const productEntries = (
  name: string,
  describe: (reports: string) => string,
): readonly ApiPackageEntry[] =>
  Object.entries(PRODUCTS).map(([product, reports]) => ({
    name: `@avwx-ts/${name}/${product}`,
    slug: `${name}-${product}`,
    dir: `packages/${name}`,
    file: `src/${product}.ts`,
    description: describe(reports),
  }));

const IWXXM = "http://icao.int/iwxxm/";
const SOURCE = "https://github.com/jjwtay/avwx-ts/blob/main";

/** Whether a type is one of IWXXM itself, and not of the schemas that it uses. */
const isOfIwxxm = (entry: ApiExport): boolean =>
  !isGenerated(entry) ||
  entry.doc.tags.some(({ name, text }) => name === "xmlNamespace" && text.startsWith(IWXXM));

/** Whether a function is for an element of IWXXM itself, as its description says. */
const isForIwxxm = (entry: ApiExport): boolean =>
  !isGenerated(entry) || entry.doc.summary.includes("<iwxxm:");

/** The entry points that the site documents, in the order of the sidebar: all of them. */
export const API_PACKAGES: readonly ApiPackageEntry[] = [
  { name: "@avwx-ts/awc-parser", slug: "awc-parser", dir: "packages/awc-parser" },
  ...productEntries(
    "awc-parser",
    (reports) => `Parses and builds the ${reports} of the Aviation Weather Center.`,
  ),
  { name: "@avwx-ts/geojson", slug: "geojson", dir: "packages/geojson" },
  {
    name: "@avwx-ts/geojson/awc",
    slug: "geojson-awc",
    dir: "packages/geojson",
    file: "src/awc.ts",
    description:
      "Converts the documents that `@avwx-ts/awc-parser` gives to GeoJSON. The types of the properties are those of [`@avwx-ts/geojson`](/api/geojson).",
  },
  {
    name: "@avwx-ts/geojson/iwxxm",
    slug: "geojson-iwxxm",
    dir: "packages/geojson",
    file: "src/iwxxm.ts",
    description:
      "Converts the documents that `@avwx-ts/iwxxm-parser` gives to GeoJSON. The types of the properties are those of [`@avwx-ts/geojson`](/api/geojson).",
  },
  { name: "@avwx-ts/derive", slug: "derive", dir: "packages/derive" },
  { name: "@avwx-ts/request", slug: "request", dir: "packages/request" },
  { name: "@avwx-ts/symbols", slug: "symbols", dir: "packages/symbols" },
  { name: "@avwx-ts/iwxxm-parser", slug: "iwxxm-parser", dir: "packages/iwxxm-parser" },
  {
    name: "@avwx-ts/iwxxm-parser/elements",
    slug: "iwxxm-parser-elements",
    dir: "packages/iwxxm-parser",
    file: "src/elements.ts",
    description: `Parses and builds single elements. This page has the functions for the elements of IWXXM itself. There are also some for each element of the schemas that it uses, such as those of GML and AIXM: see the [source](${SOURCE}/packages/iwxxm-parser/src/generated/iwxxm.xml.ts).`,
    isListed: isForIwxxm,
  },
  {
    name: "@avwx-ts/iwxxm",
    slug: "iwxxm",
    dir: "packages/iwxxm",
    description: `Types for IWXXM 2025-2. This page has those of IWXXM itself. The package also exports the types of the schemas that it uses, such as those of GML and AIXM: see the [source](${SOURCE}/packages/iwxxm/src/generated/iwxxm.ts).`,
    isListed: isOfIwxxm,
  },
  ...productEntries(
    "awc",
    (reports) => `Types for the XML of the ${reports} of the Aviation Weather Center.`,
  ),
];

/** The packages with a page under `packages/`, by the name of their directory. */
export const PACKAGE_PAGES: readonly string[] = [
  ...new Set(API_PACKAGES.map(({ dir }) => dir.replace("packages/", ""))),
];

/** The repository the site links to. */
export const REPOSITORY = "https://github.com/jjwtay/avwx-ts";
