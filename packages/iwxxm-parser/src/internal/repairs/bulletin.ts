import {
  createElement,
  getChildren,
  type XmlElement,
  type XmlNode,
  type XmlReplacement,
} from "@xmlez/adapter";

import { COLLECT, isOfAnyVersion } from "../namespaces.js";
import { isElement, tagLike, withChildren } from "./nodes.js";

/** `property` as often as it has elements, with one in each: the schemas allow no more. */
export function oneInEach(property: XmlElement): readonly XmlElement[] {
  const elements = getChildren(property).filter(isElement);
  return elements.length < 2
    ? [property]
    : elements.map((element) => withChildren(property, [element]));
}

/**
 * AWC writes all SIGMETs of a bulletin in one `<meteorologicalInformation>`, and TAFs in none. Those of
 * the United States have no `<bulletinIdentifier>` either, which gets an empty one.
 */
export const repairBulletin: XmlReplacement = (bulletin, { nameOf }) => {
  const children = getChildren(bulletin).flatMap((node): readonly XmlNode[] => {
    if (!isElement(node)) {
      return [node];
    }
    const name = nameOf(node);
    if (name === `{${COLLECT}}meteorologicalInformation`) {
      return oneInEach(node);
    }
    return isOfAnyVersion(name)
      ? [createElement(tagLike(bulletin, "meteorologicalInformation"), {}, [node])]
      : [node];
  });
  const hasIdentifier = children.some(
    (node) => isElement(node) && nameOf(node) === `{${COLLECT}}bulletinIdentifier`,
  );
  return withChildren(
    bulletin,
    hasIdentifier
      ? children
      : [...children, createElement(tagLike(bulletin, "bulletinIdentifier"))],
  );
};
