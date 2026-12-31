import type {
  IwxxmDocument,
  QuantitativeVolcanicAshConcentrationInformation,
} from "@avwx-ts/iwxxm";
import type { Feature, FeatureCollection, MultiPolygon, Point, Polygon } from "geojson";

import type { ToGeoJsonOptions, VolcanicAshConcentrationProperties } from "../../types.js";
import { collectionOf, featuresOf, type Report } from "../collection.js";
import { defined } from "../defined.js";
import { heightOf } from "./levels.js";
import { reportsOf } from "./links.js";
import { quantityIn } from "./nodes.js";
import type { Phenomenon } from "./phenomena.js";
import { milligramsPerCubicMeterOf } from "./quantities.js";
import { momentOfInstant } from "./times.js";
import { extentOf, ofAsh, ofCollection, ofVolcano, placeOf, volcanicIn } from "./volcanoes.js";

type ConcentrationFeature = Feature<
  Polygon | MultiPolygon | Point,
  VolcanicAshConcentrationProperties
>;

function featuresIn(
  information: QuantitativeVolcanicAshConcentrationInformation,
  report: Report,
): readonly ConcentrationFeature[] {
  const { volcanoes, ash } = volcanicIn(information, report);
  const common = {
    product: "volcanic-ash-concentration" as const,
    ...ofCollection(information, volcanoes),
    baseTime: momentOfInstant(
      information.dispersionModelInitialisationTime ?? information.phenomenonBaseTime,
    ),
  };
  const height = information.dispersionModelAshCloudHeight?.ElevatedLevel;
  const ashTopFtMsl = heightOf(height?.elevation, height?.verticalReference, report);
  const isForecast = ({ feature }: Phenomenon): true | undefined =>
    (feature.phenomenonCategory ?? information.phenomenonCategory).endsWith("Forecasts") ||
    undefined;
  const areas = ash.flatMap((one) =>
    featuresOf(
      extentOf(one),
      defined({
        ...common,
        ...ofAsh(one, information),
        isForecast: isForecast(one),
        minConcentrationMgM3: milligramsPerCubicMeterOf(
          quantityIn(one.properties, "ashDensityEqualsOrExceeds"),
          one.report,
        ),
      }),
      one.report,
    ),
  );
  return [
    ...volcanoes.flatMap((volcano) =>
      featuresOf(
        placeOf(volcano),
        defined({ ...common, ...ofVolcano(volcano, information), ashTopFtMsl }),
        volcano.report,
      ),
    ),
    ...areas.toSorted(
      ({ properties: a }, { properties: b }) =>
        (a.minConcentrationMgM3 ?? 0) - (b.minConcentrationMgM3 ?? 0),
    ),
  ];
}

/**
 * Converts quantitative information on concentrations of volcanic ash (QVA) of IWXXM to a point for the
 * volcano, with the `hazard` `VOLCANO`, and an area for each cloud of ash, with `VA`.
 *
 * The areas are in each other: where there are at least 5 milligrams in a cubic meter, there are also at
 * least 2. So the one with the lowest concentration comes first, and a map that draws the features in
 * their order shows all of them. A hole in an area has less ash than the area says.
 *
 * @param document - What `parseIwxxm` of `@avwx-ts/iwxxm-parser` gives. Other reports in it are ignored.
 * @param options - What happens with what is left out.
 * @returns The features: the volcano, and then the ash by its concentration.
 */
export function volcanicAshConcentrationsToGeoJson(
  document: IwxxmDocument,
  options: ToGeoJsonOptions = {},
): FeatureCollection<Polygon | MultiPolygon | Point, VolcanicAshConcentrationProperties> {
  return collectionOf(reportsOf(document), "reports", options, (information, report) =>
    information.kind === "QuantitativeVolcanicAshConcentrationInformation"
      ? featuresIn(information, report)
      : [],
  );
}
