import type {
  AnalysisAndForecastPositionAnalysisType,
  IwxxmDocument,
  IwxxmReport,
  SIGMET,
  TropicalCycloneSIGMET,
  VolcanicAshSIGMET,
} from "@avwx-ts/iwxxm";
import type { Feature, FeatureCollection, MultiPolygon, Point, Polygon } from "geojson";

import type { SigmetProperties, ToGeoJsonOptions } from "../../types.js";
import { collectionOf, featuresOf, type Report } from "../collection.js";
import { defined } from "../defined.js";
import { areaOf, limitsOf, pointIn } from "./areas.js";
import { given } from "./given.js";
import { hazardOfReport, movementOf } from "./hazards.js";
import { momentOf } from "./times.js";
import { reportsOf } from "./links.js";

type AnySigmet = SIGMET | TropicalCycloneSIGMET | VolcanicAshSIGMET;
type SigmetGeometry = Polygon | MultiPolygon | Point;

const isSigmet = (report: IwxxmReport): report is AnySigmet =>
  report.kind === "SIGMET" ||
  report.kind === "TropicalCycloneSIGMET" ||
  report.kind === "VolcanicAshSIGMET";

/** The name of the volcano or the cyclone. */
function nameIn(sigmet: AnySigmet): string | undefined {
  if (sigmet.kind === "TropicalCycloneSIGMET") {
    return sigmet.tropicalCyclone?.TropicalCyclone?.nameElement;
  }
  return sigmet.kind === "VolcanicAshSIGMET"
    ? sigmet.eruptingVolcano?.Volcano?.nameElement
    : undefined;
}

/** The areas of now, and those that are expected later. */
function featuresIn(
  { analysis, forecastPositionAnalysis }: AnalysisAndForecastPositionAnalysisType,
  ofReport: ReturnType<typeof hazardOfReport> & { readonly rawText: string | undefined },
  report: Report,
): readonly Feature<SigmetGeometry, SigmetProperties>[] {
  const convert = (
    condition: Parameters<typeof movementOf>[0] & {
      readonly geometry: Parameters<typeof areaOf>[0];
      readonly tropicalCyclonePosition?: Parameters<typeof pointIn>[0];
    },
    expectedAt?: string,
  ) =>
    featuresOf<SigmetGeometry, SigmetProperties>(
      areaOf(condition.geometry, report) ?? pointIn(condition.tropicalCyclonePosition),
      defined({
        product: "sigmet" as const,
        ...ofReport,
        expectedAt,
        ...limitsOf(condition.geometry.AirspaceVolume, report),
        ...movementOf(condition, report),
      }),
      report,
    );
  const forecast = forecastPositionAnalysis?.SIGMETPositionCollection;
  const expectedAt = momentOf(forecast?.phenomenonTime);
  return [
    ...(analysis?.SIGMETEvolvingConditionCollection?.member ?? []).flatMap(
      ({ SIGMETEvolvingCondition: condition }) => (condition ? convert(condition) : []),
    ),
    ...(forecast?.member ?? []).flatMap((member) => {
      const position = given(member)?.SIGMETPosition;
      return position ? convert(position, expectedAt) : [];
    }),
  ];
}

/**
 * Converts SIGMETs of IWXXM, with those for volcanic ash and tropical cyclones, to a feature for each
 * of their areas, and one for where each is expected later, with `expectedAt`. The circle around a
 * cyclone becomes a polygon, and one that only has the center of a cyclone is a point. An area that
 * crosses the antimeridian becomes a `MultiPolygon` with a part on each side, as GeoJSON wants it.
 *
 * @param document - What `parseIwxxm` of `@avwx-ts/iwxxm-parser` gives. Other reports in it are ignored.
 * @param options - What happens with SIGMETs that are left out.
 * @returns The features, in the order of the document. A SIGMET without an area, such as one that
 * cancels another, is left out.
 */
export function sigmetsToGeoJson(
  document: IwxxmDocument,
  options: ToGeoJsonOptions = {},
): FeatureCollection<SigmetGeometry, SigmetProperties> {
  return collectionOf(reportsOf(document), "reports", options, (sigmet, report) => {
    if (!isSigmet(sigmet)) {
      return [];
    }
    const ofReport = { ...hazardOfReport(sigmet, nameIn(sigmet)), rawText: sigmet.rawText };
    const collections = [
      ...(sigmet.analysisCollection ?? []),
      ...(sigmet.kind === "TropicalCycloneSIGMET"
        ? (sigmet.supplementaryAnalysisCollection ?? [])
        : []),
    ];
    if (collections.length === 0) {
      report("has no position");
    }
    return collections.flatMap(({ analysisAndForecastPositionAnalysis: analysis }) =>
      featuresIn(analysis, ofReport, report),
    );
  });
}
