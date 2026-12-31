/** The features that a collection of phenomena has, such as a forecast or the notice of an observatory. */
import type {
  MeteorologicalFeatureCollectionType,
  MeteorologicalFeatureType,
} from "@avwx-ts/iwxxm";

import type { Report } from "../collection.js";
import { codeOf } from "./given.js";
import type { XmlNode } from "./nodes.js";

/** A phenomenon, with the elements that the schema leaves open. */
export interface Phenomenon {
  readonly feature: MeteorologicalFeatureType;
  /** What it is, such as `VOLCANO`. */
  readonly code: string | undefined;
  readonly properties: readonly XmlNode[];
  readonly geometry: readonly XmlNode[];
  /** Tells what is wrong with it. */
  readonly report: Report;
}

/** All phenomena of `collection`. A link is reported. */
export const phenomenaIn = (
  { feature: features }: Pick<MeteorologicalFeatureCollectionType, "feature">,
  report: Report,
): readonly Phenomenon[] =>
  features.flatMap(({ MeteorologicalFeature: feature }, index) => {
    const at = `.feature[${index}]`;
    if (feature === undefined) {
      report("is a link, which is not followed", at);
      return [];
    }
    return [
      {
        feature,
        code: codeOf(feature.phenomenon),
        properties: (feature.phenomenonProperty ?? []).flatMap(({ content = [] }) => content),
        geometry: feature.phenomenonGeometry?.content ?? [],
        report: (message) => report(message, at),
      },
    ];
  });
