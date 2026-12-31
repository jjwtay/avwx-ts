import type { IwxxmDocument, VolcanoObservatoryNoticeForAviation } from "@avwx-ts/iwxxm";
import type { Feature, FeatureCollection, MultiPolygon, Point, Polygon } from "geojson";

import type { ToGeoJsonOptions, VolcanoObservatoryNoticeProperties } from "../../types.js";
import { collectionOf, featuresOf, type Report } from "../collection.js";
import { defined, filled } from "../defined.js";
import { codeOf, given, reasonOf } from "./given.js";
import { levelIn } from "./levels.js";
import { reportsOf } from "./links.js";
import { elementsIn, quantityIn, textIn } from "./nodes.js";
import type { Phenomenon } from "./phenomena.js";
import {
  extentOf,
  hasArea,
  isResuspended,
  ofAsh,
  ofCollection,
  ofVolcano,
  placeOf,
  volcanicIn,
} from "./volcanoes.js";

type NoticeFeature = Feature<Polygon | MultiPolygon | Point, VolcanoObservatoryNoticeProperties>;

/** `code`, or `undefined` when it only says that nothing is known. */
const known = (code: string | undefined): string | undefined =>
  code === "NIL" || code === "UNKNOWN" ? undefined : code;

/** What is said of the activity of a volcano. */
function activityOf({ properties }: Phenomenon) {
  const duration = elementsIn(properties, "duration");
  return {
    activity: known(textIn(properties, "activityStatus")),
    eruptionFrom:
      textIn(elementsIn(properties, "onsetTime"), "timePosition") ??
      textIn(duration, "beginPosition"),
    eruptionTo: textIn(duration, "endPosition"),
    lastAshAt: textIn(elementsIn(properties, "lastVolcanicAshEmission"), "timePosition"),
  };
}

/** Whether it is only said how high the ash is, and not where. */
const isOverVolcano = (ash: Phenomenon): boolean => !isResuspended(ash) && !hasArea(ash);

/** The ash cloud, of which a notice only says how high it is, and not where. It is over the volcano. */
function cloudOver(clouds: readonly Phenomenon[]) {
  const [cloud, ...others] = clouds;
  for (const other of others) {
    other.report("is another ash cloud without an area, which is left out");
  }
  if (cloud === undefined) {
    return {};
  }
  const { feature, geometry, properties, report } = cloud;
  if (quantityIn(geometry, "elevation") === undefined) {
    report(
      reasonOf(feature.phenomenonGeometry) === "inapplicable"
        ? "has no ash cloud"
        : "has ash of an unknown height",
    );
  }
  return {
    ashTopFtMsl: levelIn(geometry, report),
    ashHeightSource: textIn(properties, "heightSource"),
    ashMovementDirection: known(textIn(properties, "movement")),
  };
}

function featuresIn(
  notice: VolcanoObservatoryNoticeForAviation,
  report: Report,
): readonly NoticeFeature[] {
  const { volcanoes, ash } = volcanicIn(notice, report);
  if (volcanoes.length === 0) {
    report("has no volcano");
  }
  const common = {
    product: "volcano-observatory-notice" as const,
    ...ofCollection(notice, volcanoes),
    region: filled(notice.stateOrRegion.value),
    noticeNumber: filled(notice.noticeNumber.value),
    colorCode: codeOf(given(notice.currentColourCode)),
    previousColorCode: codeOf(given(notice.previousColourCode)),
    contact: filled(notice.contacts.value),
    nextNotice: filled(notice.nextNotice.value),
  };
  const cloud = volcanoes.length === 0 ? {} : cloudOver(ash.filter(isOverVolcano));
  return [
    ...volcanoes.flatMap((volcano) =>
      featuresOf(
        placeOf(volcano),
        defined({ ...common, ...ofVolcano(volcano, notice), ...activityOf(volcano), ...cloud }),
        volcano.report,
      ),
    ),
    ...ash
      .filter((one) => !isOverVolcano(one))
      .flatMap((one) =>
        featuresOf(extentOf(one), defined({ ...common, ...ofAsh(one, notice) }), one.report),
      ),
  ];
}

/**
 * Converts notices of volcano observatories (VONA) of IWXXM to a point for the volcano, with the `hazard`
 * `VOLCANO`. It has the height of the ash too, since a notice does not say where the ash is. Only ash that
 * the wind lifts again has an area of its own, with `VA`.
 *
 * @param document - What `parseIwxxm` of `@avwx-ts/iwxxm-parser` gives. Other reports in it are ignored.
 * @param options - What happens with what is left out. That there is no ash, or that it is not known how
 * high it is, is reported too.
 * @returns The features. The volcano comes first.
 */
export function volcanoObservatoryNoticesToGeoJson(
  document: IwxxmDocument,
  options: ToGeoJsonOptions = {},
): FeatureCollection<Polygon | MultiPolygon | Point, VolcanoObservatoryNoticeProperties> {
  return collectionOf(reportsOf(document), "reports", options, (notice, report) =>
    notice.kind === "VolcanoObservatoryNoticeForAviation" ? featuresIn(notice, report) : [],
  );
}
