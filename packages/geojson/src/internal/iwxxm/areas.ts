/** The areas of SIGMETs and AIRMETs, with their heights. */
import type {
  AbstractRingPropertyType,
  AirspaceVolumePropertyTypeType,
  AirspaceVolumeType,
  Curve,
  PointPropertyType,
} from "@avwx-ts/iwxxm";
import type { MultiPolygon, Point, Polygon, Position } from "geojson";

import { circleAround } from "../circle.js";
import type { Report } from "../collection.js";
import { polygonOf } from "../polygons.js";
import { smooth } from "../smooth.js";
import { given } from "./given.js";
import { isOnEarth, positionsIn } from "./positions.js";
import { feetOf, metersOf, type Quantity } from "./quantities.js";

type Segment = NonNullable<Curve["segments"]["AbstractCurveSegment"]>[number];
type Items = readonly { readonly kind: string; readonly value?: readonly number[] }[];

const listed = (
  posList: { readonly value: readonly number[] } | undefined,
  items: Items | undefined,
): readonly Position[] =>
  posList === undefined
    ? (items ?? []).flatMap(({ value }) => positionsIn(value))
    : positionsIn(posList.value);

function positionsOfSegment(segment: Segment, report: Report): readonly Position[] {
  if (segment.kind === "CircleByCenterPoint") {
    const [center] = positionsIn(segment.pos?.value ?? segment.posList?.value);
    const radius = metersOf(segment.radius, report);
    if (center === undefined || radius === undefined) {
      return [];
    }
    // The circle around a place that is not on the earth would be somewhere on it.
    return isOnEarth(center) ? circleAround(center, radius) : [center];
  }
  if (segment.kind === "CubicSpline") {
    return smooth(listed(segment.posList, segment.items as Items | undefined));
  }
  if (segment.kind === "LineStringSegment" || segment.kind === "GeodesicString") {
    return listed(segment.posList, segment.items as Items | undefined);
  }
  report(`has an edge of an unknown kind, ${segment.kind}`);
  return [];
}

function positionsOfRing(
  ring: AbstractRingPropertyType["AbstractRing"],
  report: Report,
): readonly Position[] {
  if (ring.kind === "LinearRing") {
    return listed(ring.posList, ring.items as Items | undefined);
  }
  return ring.curveMember.flatMap(({ AbstractCurve: curve }) => {
    if (curve?.kind === "LineString") {
      return listed(curve.posList, curve.items as Items | undefined);
    }
    if (curve?.kind === "Curve") {
      return (curve.segments.AbstractCurveSegment ?? []).flatMap((segment) =>
        positionsOfSegment(segment, report),
      );
    }
    report(`has an edge of an unknown kind, ${curve?.kind ?? "a link"}`);
    return [];
  });
}

/** The area of `volume`, or `undefined` when it has none. */
export function areaOf(
  volume: AirspaceVolumePropertyTypeType,
  report: Report,
): Polygon | MultiPolygon | undefined {
  const surface = given(volume.AirspaceVolume?.horizontalProjection)?.Surface;
  const patches = surface?.patches.kind === "patches" ? surface.patches.AbstractSurfacePatch : [];
  return polygonOf(
    (patches ?? []).flatMap((patch) => {
      if (patch.kind !== "PolygonPatch" || patch.exterior === undefined) {
        report(`has an area of an unknown kind, ${patch.kind}`);
        return [];
      }
      if (patch.interior !== undefined && patch.interior.length > 0) {
        report("has an area with a hole, which is filled");
      }
      const positions = positionsOfRing(patch.exterior.AbstractRing, report);
      if (!positions.every(isOnEarth)) {
        report("has a position that is not on the earth");
        return [];
      }
      return [positions];
    }),
  );
}

/** The point of a cyclone. */
export function pointIn(property: PointPropertyType | undefined): Point | undefined {
  const [position] = positionsIn(property?.Point?.pos?.value);
  return position && isOnEarth(position) ? { type: "Point", coordinates: position } : undefined;
}

/** A limit in feet: 0 for the ground, and none for one that is not a number, such as `UNL`. */
function limitOf(limit: Quantity | undefined, report: Report): number | undefined {
  return given(limit)?.value === "GND" ? 0 : feetOf(limit, report);
}

/** The heights of `volume`. */
export function limitsOf(volume: AirspaceVolumeType | undefined, report: Report) {
  return {
    baseFtMsl: limitOf(volume?.lowerLimit, report),
    topFtMsl: limitOf(volume?.upperLimit, report),
  };
}
