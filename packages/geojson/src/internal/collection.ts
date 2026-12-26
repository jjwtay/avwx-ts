import type { Feature, FeatureCollection, Geometry } from "geojson";

import type { ToGeoJsonOptions } from "../types.js";

/** Tells what is wrong with one report. `at` is a path in it, such as `.altitude`. */
export type Report = (message: string, at?: string) => void;

/**
 * The features of all `items`. `convert` gives those of one, and says itself why there are none.
 * `path` is where the items are in the document.
 */
export function collectionOf<Item, G extends Geometry, P>(
  items: readonly Item[] | undefined,
  path: string,
  { onReport }: ToGeoJsonOptions,
  convert: (item: Item, report: Report) => readonly Feature<G, P>[],
): FeatureCollection<G, P> {
  return {
    type: "FeatureCollection",
    features: (items ?? []).flatMap((item, index) =>
      convert(item, (message, at = "") => onReport?.({ path: `${path}[${index}]${at}`, message })),
    ),
  };
}

/** A feature, or none without a geometry, which is then reported. */
export function featuresOf<G extends Geometry, P>(
  geometry: G | undefined,
  properties: P,
  report: Report,
): readonly Feature<G, P>[] {
  if (geometry === undefined) {
    report("has no position");
    return [];
  }
  return [{ type: "Feature", geometry, properties }];
}
