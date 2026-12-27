import type {
  IwxxmDocument,
  MeteorologicalFeatureType,
  WAFSSignificantWeatherForecast,
} from "@avwx-ts/iwxxm";
import type { Feature, FeatureCollection, Position } from "geojson";

import type { SignificantWeatherProperties, ToGeoJsonOptions } from "../../types.js";
import { bearingAt } from "../bearing.js";
import { collectionOf, featuresOf, type Report } from "../collection.js";
import { defined, filled } from "../defined.js";
import { CLOUD_DISTRIBUTION, CLOUD_TYPE, ICING, PHENOMENA, TURBULENCE } from "./chart-codes.js";
import { type AnyGeometry, shapeOf } from "./geometries.js";
import { codeOf } from "./given.js";
import { attributeOf, childrenOf, elementsIn, quantityIn, textOf, type XmlNode } from "./nodes.js";
import { feetOf, knotsOf } from "./quantities.js";
import { momentOf, momentOfInstant } from "./times.js";
import { reportsOf } from "./links.js";

type WeatherFeature = Feature<AnyGeometry, SignificantWeatherProperties>;

/** What the element `name` in `nodes` links to in `table`. */
function valueOf(
  nodes: readonly XmlNode[],
  name: string,
  table: ReadonlyMap<string, string>,
): string | undefined {
  const [node] = elementsIn(nodes, name);
  const href = node && attributeOf(node, "href");
  return href === undefined ? undefined : table.get(codeOf({ href }) ?? "");
}

/** What it is, and how strong, how much, or which. */
function hazardIn(code: string | undefined, nodes: readonly XmlNode[]) {
  const [named] = elementsIn(nodes, "name", "siteName");
  return {
    hazard:
      valueOf(nodes, "CloudType", CLOUD_TYPE) ??
      (code === undefined ? undefined : (PHENOMENA[code] ?? code)),
    qualifier: filled(
      valueOf(nodes, "DegreeOfTurbulence", TURBULENCE) ??
        valueOf(nodes, "DegreeOfIcing", ICING) ??
        valueOf(nodes, "CloudDistribution", CLOUD_DISTRIBUTION) ??
        textOf(named),
    ),
  };
}

/** The wind at a place of a jet stream, whose axis has the positions `line`. */
function windOf(
  symbol: XmlNode,
  line: readonly Position[],
  common: SignificantWeatherProperties,
  report: Report,
): readonly WeatherFeature[] {
  const nodes = childrenOf(symbol);
  const { geometry } = shapeOf(elementsIn(nodes, "ElevatedPoint", "Point"), report);
  const bearing = geometry?.type === "Point" ? bearingAt(line, geometry.coordinates) : undefined;
  return featuresOf(
    geometry,
    defined({
      ...common,
      windDirectionDeg: bearing === undefined ? undefined : (bearing + 180) % 360,
      windSpeedKt: knotsOf(quantityIn(nodes, "windSpeed"), report),
      levelFtMsl: feetOf(quantityIn(nodes, "elevation"), report),
      strongWindBaseFtMsl: feetOf(quantityIn(nodes, "IsotachLowerElevation"), report),
      strongWindTopFtMsl: feetOf(quantityIn(nodes, "IsotachUpperElevation"), report),
    }),
    report,
  );
}

function featuresIn(
  feature: MeteorologicalFeatureType,
  forecast: WAFSSignificantWeatherForecast,
  report: Report,
): readonly WeatherFeature[] {
  const center = feature.originatingCentre ?? forecast.originatingCentre;
  const nodes = (feature.phenomenonProperty ?? []).flatMap(({ content = [] }) => content);
  const area = feature.phenomenonGeometry?.content ?? [];
  const common = defined({
    product: "significant-weather" as const,
    centerName: textOf(elementsIn(center.content ?? [], "WorldAreaForecastCentre")[0]),
    featureId: feature.identifier?.value,
    issuedAt: momentOfInstant(feature.issueTime ?? forecast.issueTime),
    baseTime: momentOfInstant(feature.phenomenonBaseTime ?? forecast.phenomenonBaseTime),
    validAt: momentOf(feature.phenomenonTime ?? forecast.phenomenonTime),
    ...hazardIn(codeOf(feature.phenomenon), nodes),
  });
  const { geometry, line = [] } = shapeOf(area, report);
  const winds = elementsIn(nodes, "WAFSJetStreamWindSymbol");
  // The heights of the winds are theirs, and not those of the axis.
  const level = winds.length > 0 ? undefined : quantityIn([...area, ...nodes], "elevation");
  return [
    ...featuresOf(
      geometry,
      defined({
        ...common,
        baseFtMsl: feetOf(quantityIn(area, "lowerElevation"), report),
        topFtMsl: feetOf(quantityIn(area, "upperElevation"), report),
        levelFtMsl: feetOf(level, report),
      }),
      report,
    ),
    ...winds.flatMap((symbol) => windOf(symbol, line, common, report)),
  ];
}

/**
 * Converts the significant weather forecasts (SIGWX) of the World Area Forecast System in IWXXM to
 * features: areas of turbulence, icing and clouds, the axes of jet streams with the wind at places of
 * them, the tropopause, and the places of volcanoes, cyclones and releases of radioactive materials.
 *
 * @param document - What `parseIwxxm` of `@avwx-ts/iwxxm-parser` gives. Other reports in it are ignored.
 * @param options - What happens with what is left out.
 * @returns The features, in the order of the document. The wind of a jet stream comes after its axis.
 */
export function significantWeatherToGeoJson(
  document: IwxxmDocument,
  options: ToGeoJsonOptions = {},
): FeatureCollection<AnyGeometry, SignificantWeatherProperties> {
  return collectionOf(reportsOf(document), "reports", options, (forecast, report) =>
    forecast.kind === "WAFSSignificantWeatherForecast"
      ? forecast.feature.flatMap(({ MeteorologicalFeature: feature }, index) => {
          const at = `.feature[${index}]`;
          if (feature === undefined) {
            report("is a link, which is not followed", at);
            return [];
          }
          return featuresIn(feature, forecast, (message) => report(message, at));
        })
      : [],
  );
}
