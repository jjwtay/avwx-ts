/** Elements with other content, and what the repairs ask about them. */
import {
  createElement,
  getAttributes,
  getChildren,
  getTagName,
  isXmlText,
  type XmlElement,
  type XmlNames,
  type XmlNode,
} from "@xmlez/adapter";

import { IWXXM } from "../namespaces.js";

export const isElement = (node: XmlNode): node is XmlElement => !isXmlText(node);

export const withChildren = (element: XmlElement, children: readonly XmlNode[]): XmlElement =>
  createElement(getTagName(element), getAttributes(element), children);

/** `name` with the prefix of `element`, to make another element in its namespace. */
export function tagLike(element: XmlElement, name: string): string {
  const tag = getTagName(element);
  return `${tag.slice(0, tag.indexOf(":") + 1)}${name}`;
}

/** `element` with another name, in its namespace. */
export const renamed = (element: XmlElement, name: string): XmlElement =>
  createElement(tagLike(element, name), getAttributes(element), getChildren(element));

/** The element in `parent` with the `name` of IWXXM. */
export const childOf = (
  parent: XmlElement | undefined,
  name: string,
  { nameOf }: XmlNames,
): XmlElement | undefined =>
  parent &&
  getChildren(parent)
    .filter(isElement)
    .find((node) => nameOf(node) === `{${IWXXM}}${name}`);

/** `element` with `change` made to it and to all elements in it, the innermost first. */
export function changed(
  element: XmlElement,
  change: (element: XmlElement) => XmlElement,
): XmlElement {
  return change(
    withChildren(
      element,
      getChildren(element).map((node) => (isElement(node) ? changed(node, change) : node)),
    ),
  );
}

/** Whether the Aviation Weather Center made `report` from its text. */
export const isOfAwc = (report: XmlElement, { attributesOf }: XmlNames): boolean =>
  attributesOf(report)["translationCentreName"] === "NWS/AWC";
