/**
 * Reads the cache files of the Aviation Weather Center, which have all current reports, and fails when
 * something in them is not read, is not the same after writing it, does not become good GeoJSON, or has
 * another flight category than AWC gives. It also compares IWXXM of AWC with this XML. Then what AWC sends has changed, and `scripts/generate/` may
 * need another correction.
 *
 * It is not a part of `npm run check`, so that AWC being down never blocks a change. Run it with
 * `npm run check:live`, which builds the packages first.
 */
import { setDefaultAutoSelectFamilyAttemptTimeout } from "node:net";
import { isDeepStrictEqual } from "node:util";
import process from "node:process";
import { gunzipSync } from "node:zlib";

import type { ParseOptions } from "@avwx-ts/awc-parser";
import { buildGairmets, parseGairmets } from "@avwx-ts/awc-parser/gairmet";
import { buildMetars, parseMetars } from "@avwx-ts/awc-parser/metar";
import { buildPireps, parsePireps } from "@avwx-ts/awc-parser/pirep";
import { buildSigmets, parseSigmets } from "@avwx-ts/awc-parser/sigmet";
import { buildStations, parseStations } from "@avwx-ts/awc-parser/station";
import { buildTafs, parseTafs } from "@avwx-ts/awc-parser/taf";
import {
  gairmetsToGeoJson,
  metarsToGeoJson,
  pirepsToGeoJson,
  sigmetsToGeoJson,
  stationsToGeoJson,
  tafsToGeoJson,
} from "@avwx-ts/geojson/awc";
import type {
  GairmetProperties,
  SigmetProperties,
  MetarProperties,
  PirepProperties,
  SurfaceWeather,
  ToGeoJsonOptions,
  ToGeoJsonReport,
} from "@avwx-ts/geojson";
import { getCacheUrl, type Product } from "@avwx-ts/request";
import type { XmlAdapter } from "@xmlez/adapter";
import {
  type PirepWeather,
  pirepSymbol,
  stationSymbol,
  gairmetStyle,
  sigmetStyle,
} from "@avwx-ts/symbols";
import { saxAdapter } from "@xmlez/adapter-sax";
import type { FeatureCollection, Geometry } from "geojson";

import { badFeatures } from "./check-live/geojson-problems.ts";
import { iwxxmProblems } from "./check-live/iwxxm.ts";
import { leftOut } from "./check-live/left-out.ts";

const TIMEOUT_MS = 30_000;
const SHOWN = 10;

/**
 * For how long to try each address of AWC. Node.js gives up after 250 ms, and then fails when the
 * others cannot be reached, such as those of IPv6 in a network without it.
 */
const CONNECT_TIMEOUT_MS = 5000;
setDefaultAutoSelectFamilyAttemptTimeout(CONNECT_TIMEOUT_MS);

/** What is wrong with the current file of `product`, one line for each kind of problem. */
async function problemsOf<T extends { readonly data: object }>(
  product: Product,
  parse: (xml: string, adapter: XmlAdapter, options: ParseOptions) => T,
  build: (response: T, adapter: XmlAdapter) => string,
  toGeoJson: (response: T, options: ToGeoJsonOptions) => FeatureCollection<Geometry, unknown>,
  compare: (response: T, properties: readonly unknown[]) => readonly string[] = () => [],
): Promise<readonly string[]> {
  const response = await fetch(getCacheUrl(product), {
    headers: { "user-agent": "avwx-ts-check" },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) {
    throw new Error(`${product}: HTTP ${response.status}`);
  }
  const xml = gunzipSync(Buffer.from(await response.arrayBuffer())).toString("utf8");
  const counts = new Map<string, number>();
  const read = parse(xml, saxAdapter, {
    onReport: ({ path, message }) => {
      const text = `${path.replace(/\[\d+\]/g, "")}: ${message}`;
      counts.set(text, (counts.get(text) ?? 0) + 1);
    },
  });
  const reports = Object.values(read.data).find(Array.isArray)?.length ?? 0;
  const sent = Number(/num_results="(\d+)"/.exec(xml)?.[1]);
  const left: ToGeoJsonReport[] = [];
  const collection = toGeoJson(read, {
    onReport: (report) => left.push(report),
  }) as FeatureCollection;
  const bad = badFeatures(collection);
  console.log(`${product}: read ${reports} of ${sent}, as ${collection.features.length} features`);
  const { notes, problems: tooMuch } = leftOut(left, reports);
  for (const note of notes) {
    console.log(`${product}: ${note}`);
  }
  return [
    ...[...counts].slice(0, SHOWN).map(([text, count]) => `${count} times ${text}`),
    ...(reports === sent ? [] : [`${sent - reports} reports are missing`]),
    ...(isDeepStrictEqual(parse(build(read, saxAdapter), saxAdapter, {}), read)
      ? []
      : ["is not the same after writing it"]),
    ...(bad.length === 0
      ? []
      : [`${bad.length} features are not good GeoJSON, such as ${JSON.stringify(bad[0])}`]),
    ...tooMuch,
    ...compare(
      read,
      collection.features.map(({ properties }) => properties),
    ),
  ].map((problem) => `${product}: ${problem}`);
}

/** The METARs whose flight category is not that of AWC. */
function otherCategories(
  { data }: ReturnType<typeof parseMetars>,
  properties: readonly unknown[],
): readonly string[] {
  // By their text, since METARs without a position have no feature.
  const categories = new Map(
    properties.map((one) => {
      const { rawText, flightCategory = "" } = one as MetarProperties;
      return [rawText, flightCategory];
    }),
  );
  const others = (data.METAR ?? []).filter(({ raw_text, flight_category = "" }) => {
    const category = categories.get(raw_text);
    return category !== undefined && category !== flight_category;
  });
  return others.length === 0
    ? []
    : [`${others.length} have another flight category, such as ${others[0]?.raw_text}`];
}

/** The codes for weather and clouds of METARs and TAFs that have no symbol. */
function unknownWeather(_response: unknown, properties: readonly unknown[]): readonly string[] {
  const unknown = (properties as readonly SurfaceWeather[])
    .filter(({ clouds, weather }) => clouds !== undefined || weather !== undefined)
    .map((one) => ({ ...one, label: stationSymbol(one).label }))
    .filter(({ clouds, label }) =>
      clouds === undefined
        ? label.includes("nknown weather")
        : /nknown weather|sky not known/i.test(label),
    )
    .map(({ label }) => label);
  return unknown.length === 0
    ? []
    : [`${unknown.length} have weather or clouds without a symbol, such as ${unknown[0]}`];
}

/** The labels of areas whose hazard has no style. */
function unknownHazards(labels: readonly string[]): readonly string[] {
  const unknown = labels.filter((label) => label.includes("unknown hazard"));
  return unknown.length === 0 ? [] : [`areas have no style: ${[...new Set(unknown)].join("; ")}`];
}

/** The intensities of PIREPs that have no symbol of their own. */
function unknownIntensities(_response: unknown, properties: readonly unknown[]): readonly string[] {
  const layers = (properties as readonly PirepProperties[]).flatMap(
    ({ turbulence = [], icing = [] }): readonly PirepWeather[] => [
      ...turbulence.map((layer) => ({ turbulence: [layer] })),
      ...icing.map((layer) => ({ icing: [layer] })),
    ],
  );
  const codes = layers
    .filter((layer) => pirepSymbol(layer).label.includes("unknown intensity"))
    .map(({ turbulence, icing }) => (turbulence ?? icing)?.[0]?.intensity)
    .filter((code) => code !== undefined);
  return codes.length === 0
    ? []
    : [`intensities have no symbol: ${[...new Set(codes)].join(", ")}`];
}

const problems = (
  await Promise.all([
    problemsOf("metar", parseMetars, buildMetars, metarsToGeoJson, (response, properties) => [
      ...otherCategories(response, properties),
      ...unknownWeather(response, properties),
    ]),
    problemsOf("taf", parseTafs, buildTafs, tafsToGeoJson, unknownWeather),
    problemsOf("pirep", parsePireps, buildPireps, pirepsToGeoJson, unknownIntensities),
    problemsOf("sigmet", parseSigmets, buildSigmets, sigmetsToGeoJson, (_response, properties) =>
      unknownHazards(
        (properties as readonly SigmetProperties[]).map((one) => sigmetStyle(one).label),
      ),
    ),
    problemsOf(
      "gairmet",
      parseGairmets,
      buildGairmets,
      gairmetsToGeoJson,
      (_response, properties) =>
        unknownHazards(
          (properties as readonly GairmetProperties[]).map((one) => gairmetStyle(one).label),
        ),
    ),
    problemsOf("station", parseStations, buildStations, stationsToGeoJson),
    iwxxmProblems(),
  ])
).flat();

for (const problem of problems) {
  console.error(problem);
}
process.exitCode = problems.length === 0 ? 0 : 1;
