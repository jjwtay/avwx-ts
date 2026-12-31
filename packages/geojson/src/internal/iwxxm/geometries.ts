/** The geometries of the elements that the schema leaves open. */
import type { LineString, MultiLineString, MultiPolygon, Point, Polygon, Position } from "geojson";

import { circleAround } from "../circle.js";
import type { Report } from "../collection.js";
import { lineOf } from "../lines.js";
import { polygonOf } from "../polygons.js";
import { smooth } from "../smooth.js";
import { childrenOf, elementsIn, nameOf, numbersOf, quantityIn, type XmlNode } from "./nodes.js";
import { isOnEarth, onEarth, positionsIn, ringsOnEarth } from "./positions.js";
import { metersOf } from "./quantities.js";

export type AnyGeometry = Point | LineString | MultiLineString | Polygon | MultiPolygon;

/** A geometry, and the positions of a line as they were given. */
export interface Shape {
  readonly geometry?: AnyGeometry | undefined;
  readonly line?: readonly Position[];
}

const SURFACES: ReadonlySet<string> = new Set([
  "ElevatedSurface",
  "ElevatedVolume",
  "Polygon",
  "Surface",
]);

/** Whether `node` is a geometry with an area. */
export const isSurface = (node: XmlNode): boolean => SURFACES.has(nameOf(node));

const listed = (node: XmlNode): readonly Position[] =>
  elementsIn(childrenOf(node), "pos", "posList").flatMap((list) => positionsIn(numbersOf(list)));

/** The positions of a line or of an edge, in the order of its parts. */
function positionsAlong(nodes: readonly XmlNode[], report: Report): readonly Position[] {
  const parts = elementsIn(
    nodes,
    "CubicSpline",
    "LineStringSegment",
    "GeodesicString",
    "LinearRing",
    "LineString",
    "CircleByCenterPoint",
  );
  if (parts.length === 0) {
    report("has a line of an unknown kind");
  }
  return parts.flatMap((part) => {
    const positions = listed(part);
    if (nameOf(part) === "CubicSpline") {
      return smooth(positions);
    }
    const [center] = positions;
    if (nameOf(part) !== "CircleByCenterPoint" || center === undefined || !isOnEarth(center)) {
      return positions;
    }
    const radius = metersOf(quantityIn([part], "radius"), report);
    return radius === undefined ? [] : circleAround(center, radius);
  });
}

/** The geometry of the first of `nodes`. */
export function shapeOf(nodes: readonly XmlNode[], report: Report): Shape {
  const node = nodes.find((one) => nameOf(one) !== "#text");
  if (node === undefined) {
    return {};
  }
  const name = nameOf(node);
  if (name === "Point" || name === "ElevatedPoint") {
    const [position] = onEarth(listed(node), report);
    return { geometry: position && { type: "Point", coordinates: position } };
  }
  if (name === "Curve" || name === "LineString" || name === "CompositeCurve") {
    const line = onEarth(listed(node), report);
    const along = line.length === 0 ? [] : positionsAlong([node], report);
    return { geometry: lineOf(along), line };
  }
  if (isSurface(node)) {
    const rings = elementsIn([node], "PolygonPatch", "Polygon").map((patch) => {
      const [edge = [], holes = []] = ["exterior", "interior"].map((side) =>
        elementsIn([patch], side).map((ring) => positionsAlong([ring], report)),
      );
      return ringsOnEarth(edge[0] ?? [], holes, report);
    });
    return { geometry: polygonOf(rings) };
  }
  report(`has a geometry of an unknown kind, ${name}`);
  return {};
}
