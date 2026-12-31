/** What a SIGMET has in another way in IWXXM 3.0. The versions after it are as 2025-2. */
import {
  createElement,
  getAttributes,
  getChildren,
  type XmlElement,
  type XmlNames,
  type XmlNode,
  type XmlReplacement,
} from "@xmlez/adapter";

import { GML, XLINK } from "../namespaces.js";
import { isElement, tagLike, withChildren } from "../repairs/nodes.js";
import { isOlder } from "./names.js";

const childrenOf = (element: XmlElement, name: string, names: XmlNames): readonly XmlElement[] =>
  getChildren(element).filter((node) => isOlder(node, name, names));

/** The cyclone or volcano that a collection is about, which is only in 3.0. */
const SUBJECTS = ["tropicalCycloneId", "volcanoId"];

const subjectOf = (property: XmlElement, { attributesOf }: XmlNames): string | undefined =>
  getChildren(property)
    .filter(isElement)
    .flatMap((collection) => SUBJECTS.map((name) => attributesOf(collection)[name]))
    .find((subject) => subject !== undefined);

/** `position` for another area: a link to it, as an identifier is only there once. */
function linkTo(position: XmlElement, { attributesOf }: XmlNames): XmlElement {
  const [point] = getChildren(position).filter(isElement);
  const id = point && attributesOf(point)[`{${GML}}id`];
  return id === undefined
    ? position
    : createElement(tagLike(position, "tropicalCyclonePosition"), {
        "xmlns:xlink": XLINK,
        "xlink:href": `#${id}`,
      });
}

/** `collection` with the position of the cyclone in each of its areas, when it has one. */
function withPositions(collection: XmlElement, names: XmlNames): readonly XmlNode[] {
  const children = getChildren(collection);
  const [position] = childrenOf(collection, "tropicalCyclonePosition", names);
  const areas = childrenOf(collection, "member", names).flatMap((member) =>
    getChildren(member).filter(isElement),
  );
  if (position === undefined || areas.length === 0) {
    return children;
  }
  return children
    .filter((node) => node !== position)
    .map((node) =>
      isOlder(node, "member", names)
        ? withChildren(
            node,
            getChildren(node).map((area) =>
              isElement(area)
                ? withChildren(area, [
                    area === areas[0] ? position : linkTo(position, names),
                    ...getChildren(area),
                  ])
                : area,
            ),
          )
        : node,
    );
}

/** `property` with its collection named as in 2025-2. */
function withCollection(
  property: XmlElement,
  name: string,
  hasOneSubject: boolean,
  names: XmlNames,
): XmlElement {
  return withChildren(
    property,
    getChildren(property).map((node) => {
      if (!isElement(node)) {
        return node;
      }
      const attributes = Object.entries(getAttributes(node)).filter(
        ([attribute]) => !hasOneSubject || !SUBJECTS.includes(attribute),
      );
      return createElement(
        tagLike(node, name),
        Object.fromEntries(attributes),
        withPositions(node, names),
      );
    }),
  );
}

/**
 * The analyses and the forecasts became pairs. Those about the same cyclone or volcano belong together,
 * and so do a single one of each. Others stay alone, since nothing says which belong together. With two
 * cyclones or volcanoes, 2025-2 does not say which one is meant, and its identifier is told.
 */
export const convertSigmet: XmlReplacement = (sigmet, names) => {
  const analyses = childrenOf(sigmet, "analysis", names);
  const forecasts = childrenOf(sigmet, "forecastPositionAnalysis", names);
  const all = [...analyses, ...forecasts];
  const [first] = all;
  if (first === undefined) {
    return undefined;
  }
  const subjects = new Set(all.map((property) => subjectOf(property, names)));
  const paired = new Map(
    analyses.flatMap((analysis) => {
      const subject = subjectOf(analysis, names);
      const isSame = (property: XmlElement) => subjectOf(property, names) === subject;
      const [forecast, ...more] = forecasts.filter(isSame);
      const isOnly = more.length === 0 && analyses.filter(isSame).length === 1;
      return forecast !== undefined && isOnly ? [[analysis, forecast] as const] : [];
    }),
  );
  const alone = forecasts.filter((forecast) => ![...paired.values()].includes(forecast));
  const pairOf = (analysis: XmlElement | undefined, forecast: XmlElement | undefined) =>
    createElement(tagLike(sigmet, "analysisCollection"), {}, [
      createElement(tagLike(sigmet, "analysisAndForecastPositionAnalysis"), {}, [
        ...(analysis
          ? [
              withCollection(
                analysis,
                "SIGMETEvolvingConditionCollection",
                subjects.size === 1,
                names,
              ),
            ]
          : []),
        ...(forecast
          ? [withCollection(forecast, "SIGMETPositionCollection", subjects.size === 1, names)]
          : []),
      ]),
    ]);
  return withChildren(
    sigmet,
    getChildren(sigmet).flatMap((node) => {
      if (node === first) {
        return [
          ...analyses.map((analysis) => pairOf(analysis, paired.get(analysis))),
          ...alone.map((forecast) => pairOf(undefined, forecast)),
        ];
      }
      return isElement(node) && all.includes(node) ? [] : [node];
    }),
  );
};
