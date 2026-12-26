import type { FeatureCollection, Geometry } from "geojson";
import { describe, expect, it } from "vitest";

import { badFeatures } from "../check-live/geojson-problems.ts";

const collectionOf = (geometry: Geometry): FeatureCollection => ({
  type: "FeatureCollection",
  features: [{ type: "Feature", geometry, properties: {} }],
});
const SQUARE = [
  [0, 0],
  [1, 0],
  [1, 1],
  [0, 0],
];

describe("badFeatures", () => {
  it("accepts what is on the earth, closed and counterclockwise", () => {
    expect(badFeatures(collectionOf({ type: "Point", coordinates: [180, -90] }))).toEqual([]);
    expect(badFeatures(collectionOf({ type: "Polygon", coordinates: [SQUARE] }))).toEqual([]);
  });

  it.each<[string, Geometry]>([
    ["a longitude above 180", { type: "Point", coordinates: [182, 0] }],
    ["a clockwise ring", { type: "Polygon", coordinates: [SQUARE.toReversed()] }],
    ["an open ring", { type: "Polygon", coordinates: [[...SQUARE.slice(0, 3), [0, 1]]] }],
    ["a line of one position", { type: "LineString", coordinates: [[0, 0]] }],
  ])("finds %s", (_name, geometry) => {
    expect(badFeatures(collectionOf(geometry))).toHaveLength(1);
  });
});
