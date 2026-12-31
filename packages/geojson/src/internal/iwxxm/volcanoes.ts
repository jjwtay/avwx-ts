/** What the notices of volcano observatories and the information on concentrations of ash have in common. */
import type { MeteorologicalFeatureCollectionType, StringWithNilReasonType } from "@avwx-ts/iwxxm";
import type { MultiPolygon, Point, Polygon } from "geojson";

import type { Report } from "../collection.js";
import { filled } from "../defined.js";
import { isSurface, shapeOf } from "./geometries.js";
import { heightOf, levelIn, levelsIn } from "./levels.js";
import { childrenOf, elementsIn, quantityIn, textIn } from "./nodes.js";
import { type Phenomenon, phenomenaIn } from "./phenomena.js";
import { momentOf, momentOfInstant } from "./times.js";

type Collection = MeteorologicalFeatureCollectionType & {
  readonly remarks: StringWithNilReasonType;
};

const isVolcano = ({ code }: Phenomenon): boolean => code === "VOLCANO";
/** Whether it is ash that has fallen, and that the wind lifts again. */
export const isResuspended = ({ code }: Phenomenon): boolean => code === "RESUSPENDED_VOLCANIC_ASH";
const isAsh = (one: Phenomenon): boolean => one.code === "VOLCANIC_ASH" || isResuspended(one);

/** The volcanoes and the ash of `collection`, in the order of the document. All else is reported. */
export function volcanicIn(collection: Collection, report: Report) {
  const phenomena = phenomenaIn(collection, report);
  for (const other of phenomena.filter((one) => !isVolcano(one) && !isAsh(one))) {
    other.report(`has an unexpected phenomenon, ${other.code ?? "without a code"}`);
  }
  return { volcanoes: phenomena.filter(isVolcano), ash: phenomena.filter(isAsh) };
}

const nameOfVolcano = ({ properties }: Phenomenon) => ({
  qualifier: textIn(properties, "name"),
  volcanoNumber: textIn(properties, "IAVCEINumber"),
});

/** What `collection` says of all its features. */
export function ofCollection(collection: Collection, volcanoes: readonly Phenomenon[]) {
  const unit = elementsIn(collection.originatingCentre.content ?? [], "UnitTimeSlice").flatMap(
    childrenOf,
  );
  const [volcano, ...others] = volcanoes;
  return {
    centerId: textIn(unit, "designator"),
    centerName: textIn(unit, "name"),
    issuedAt: momentOfInstant(collection.issueTime),
    remarks: filled(collection.remarks.value),
    // With several volcanoes it is not known which one the ash is from.
    ...(volcano === undefined || others.length > 0 ? {} : nameOfVolcano(volcano)),
  };
}

const validAt = ({ feature }: Phenomenon, collection: Collection): string | undefined =>
  momentOf(feature.phenomenonTime ?? collection.phenomenonTime);

/** What a volcano has in every document. */
export const ofVolcano = (volcano: Phenomenon, collection: Collection) => ({
  ...nameOfVolcano(volcano),
  hazard: "VOLCANO" as const,
  validAt: validAt(volcano, collection),
  elevationFt: levelIn(elementsIn(volcano.properties, "sourceElevation"), volcano.report),
});

/** What an area of ash has in every document. */
export function ofAsh(ash: Phenomenon, collection: Collection) {
  const { geometry, properties, report } = ash;
  const { baseFtMsl, topFtMsl } = levelsIn(geometry, report);
  return {
    hazard: "VA" as const,
    validAt: validAt(ash, collection),
    isResuspended: isResuspended(ash) || undefined,
    baseFtMsl,
    topFtMsl:
      topFtMsl ??
      levelIn(elementsIn(properties, "height"), report) ??
      heightOf(quantityIn(geometry, "elevation"), textIn(geometry, "verticalReference"), report),
  };
}

/** Where a volcano is. */
export function placeOf({ geometry, report }: Phenomenon): Point | undefined {
  const { geometry: shape } = shapeOf(geometry, report);
  return shape?.type === "Point" ? shape : undefined;
}

/** Where ash is. */
export function extentOf({ geometry, report }: Phenomenon): Polygon | MultiPolygon | undefined {
  const { geometry: shape } = shapeOf(geometry, report);
  return shape?.type === "Polygon" || shape?.type === "MultiPolygon" ? shape : undefined;
}

export const hasArea = ({ geometry }: Phenomenon): boolean => geometry.some(isSurface);
