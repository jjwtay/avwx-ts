/**
 * Reads IWXXM of the Aviation Weather Center, and compares it with the XML of its own for the same
 * reports. `@avwx-ts/iwxxm-parser` repairs what AWC writes in another way than the schemas; when AWC
 * corrects something, such as the order of the coordinates in a METAR, a repair would do harm. Then
 * this finds a difference.
 */
import { isDeepStrictEqual } from "node:util";

import type { IwxxmDocument } from "@avwx-ts/iwxxm";
import { parseIwxxm } from "@avwx-ts/iwxxm-parser";
import { buildMeteorologicalBulletin } from "@avwx-ts/iwxxm-parser/elements";
import { parseMetars } from "@avwx-ts/awc-parser/metar";
import { parseTafs } from "@avwx-ts/awc-parser/taf";
import * as awc from "@avwx-ts/geojson/awc";
import * as iwxxm from "@avwx-ts/geojson/iwxxm";
import type { MetarProperties, TafProperties, ToGeoJsonReport } from "@avwx-ts/geojson";
import { saxAdapter } from "@xmlez/adapter-sax";
import type { FeatureCollection, Geometry, Point } from "geojson";

import { badFeatures } from "./geojson-problems.ts";
import { leftOut, NOT_IN_TEXT } from "./left-out.ts";

const API = "https://aviationweather.gov/api/data";
const TIMEOUT_MS = 30_000;
/** Stations of all parts of the world. */
const IDS =
  "KJFK,KDEN,KSFO,PANC,PHNL,CYYZ,CYVR,MMMX,SAEZ,SBGR,SCEL,EGLL,LFPG,EDDF,ESSA,EFHK,LEMD,LIRF,UUEE,HECA,FAOR,HKJK,OMDB,VIDP,VHHH,WSSS,RJTT,RKSI,YSSY,NZAA";
/** AWC rounds the coordinates in its own XML. */
const MOST_DEGREES_APART = 0.01;

async function answerOf(query: string): Promise<string> {
  const response = await fetch(`${API}/${query}`, {
    headers: { "user-agent": "avwx-ts-check" },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) {
    throw new Error(`${query}: HTTP ${response.status}`);
  }
  return response.text();
}

/** The reports in `xml`, and what is wrong with them. AWC sends nothing when there are none. */
function read(xml: string): { document: IwxxmDocument; problems: readonly string[] } {
  if (xml === "") {
    return { document: { reports: [] }, problems: [] };
  }
  const problems = new Set<string>();
  const document = parseIwxxm(xml, saxAdapter, {
    onReport: ({ path, message }) => problems.add(`${path}: ${message}`.replace(/\[\d+\]/g, "")),
  });
  const sent = xml.match(/<iwxxm:(?:METAR|SPECI|TAF|\w*SIGMET)[ >]/g)?.length ?? 0;
  if (document.reports.length !== sent) {
    problems.add(`${sent - document.reports.length} of ${sent} reports are missing`);
  }
  const written = buildMeteorologicalBulletin(
    {
      kind: "MeteorologicalBulletin",
      id: "b",
      bulletinIdentifier: "b",
      meteorologicalInformation: document.reports.map((AbstractFeature) => ({ AbstractFeature })),
    },
    saxAdapter,
  );
  // The raw text is in a comment, which is not written.
  const again = parseIwxxm(written, saxAdapter, { repairs: false }).reports.map((report, index) => {
    const rawText = document.reports[index]?.rawText;
    return rawText === undefined ? report : { ...report, rawText };
  });
  if (!isDeepStrictEqual(again, document.reports)) {
    problems.add("is not the same after writing it");
  }
  const texts = document.reports.filter(({ rawText }) => rawText !== undefined).length;
  if (texts !== document.reports.length) {
    problems.add(`${document.reports.length - texts} of ${sent} reports have no raw text`);
  }
  return { document, problems: [...problems] };
}

type Compared = MetarProperties | TafProperties;

/** The features that have another position or another value for one of `names` than AWC gives. */
function differences<P extends Compared>(
  own: FeatureCollection<Point, P>,
  other: FeatureCollection<Point, P>,
  keyOf: (properties: P) => string,
  names: readonly (keyof P & string)[],
): readonly string[] {
  const byKey = new Map(own.features.map((feature) => [keyOf(feature.properties), feature]));
  const compared = other.features.flatMap((feature) => {
    const same = byKey.get(keyOf(feature.properties));
    return same === undefined ? [] : [[same, feature] as const];
  });
  // Each format is asked for on its own, so a few reports can be newer in one of them.
  if (compared.length < own.features.length / 2) {
    return [`only ${compared.length} of ${own.features.length} are in both formats`];
  }
  return compared.flatMap(([a, b]) => {
    const isNear = a.geometry.coordinates.every(
      (x, index) => Math.abs(x - (b.geometry.coordinates[index] ?? Infinity)) < MOST_DEGREES_APART,
    );
    // What is not known in IWXXM is not wrong: AWC leaves out much of it.
    const wrong = names.filter(
      (name) => b.properties[name] !== undefined && a.properties[name] !== b.properties[name],
    );
    return [...(isNear ? [] : ["position"]), ...wrong].map(
      (name) => `another ${name} for ${a.properties.rawText}`,
    );
  });
}

/** What is wrong with the IWXXM that AWC sends now, one line for each kind of problem. */
export async function iwxxmProblems(): Promise<readonly string[]> {
  const [metarXml, metarIwxxm, tafXml, tafIwxxm, international, domestic] = await Promise.all(
    [
      `metar?ids=${IDS}&format=xml`,
      `metar?ids=${IDS}&format=iwxxm`,
      `taf?ids=${IDS}&format=xml`,
      `taf?ids=${IDS}&format=iwxxm`,
      "isigmet?format=iwxxm",
      "airsigmet?format=iwxxm",
    ].map(answerOf),
  );
  const [metars, tafs, ...sigmets] = [metarIwxxm, tafIwxxm, international, domestic].map((xml) =>
    read(xml ?? ""),
  );
  const left: ToGeoJsonReport[] = [];
  const options = { onReport: (report: ToGeoJsonReport) => left.push(report) };
  const metarFeatures = iwxxm.metarsToGeoJson(metars?.document ?? { reports: [] }, options);
  const tafFeatures = iwxxm.tafsToGeoJson(tafs?.document ?? { reports: [] }, options);
  const areas = sigmets.map(({ document }) => iwxxm.sigmetsToGeoJson(document, options));
  const collections: readonly FeatureCollection<Geometry>[] = [
    metarFeatures as FeatureCollection<Geometry>,
    tafFeatures as FeatureCollection<Geometry>,
    ...(areas as FeatureCollection<Geometry>[]),
  ];
  console.log(
    `iwxxm: ${metarFeatures.features.length} features of METARs, ${tafFeatures.features.length} of TAFs, ${areas.map(({ features }) => features.length).join(" and ")} of SIGMETs`,
  );
  // How much of it is too much is checked in the files with all reports.
  const inOtherWords = left.filter(({ message }) => message.startsWith(NOT_IN_TEXT));
  for (const note of leftOut(inOtherWords, Infinity).notes) {
    console.log(`iwxxm: ${note}`);
  }
  return [
    ...[metars, tafs, ...sigmets].flatMap((one) => one?.problems ?? []),
    ...collections
      .flatMap((collection) => badFeatures(collection))
      .slice(0, 5)
      .map((bad) => `not good GeoJSON: ${JSON.stringify(bad)}`),
    ...left
      .filter((report) => !inOtherWords.includes(report))
      .slice(0, 10)
      .map(({ path, message }) => `${path} ${message}`),
    ...differences(
      awc.metarsToGeoJson(parseMetars(metarXml ?? "", saxAdapter)),
      metarFeatures,
      ({ stationId, observedAt }) => `${stationId} ${observedAt}`,
      ["windDirectionDeg", "windIsVariable", "windSpeedKt", "temperatureC", "weather", "rawText"],
    ),
    ...differences(
      awc.tafsToGeoJson(parseTafs(tafXml ?? "", saxAdapter)),
      tafFeatures,
      // AWC gives neither which probability it is, nor two changes of a kind in another order.
      ({ stationId, issuedAt, validFrom, validTo, change = "" }) =>
        `${stationId} ${issuedAt} ${validFrom} ${validTo} ${change}`,
      ["visibilitySm", "weather", "rawText"],
    ),
  ].map((problem) => `iwxxm: ${problem}`);
}
