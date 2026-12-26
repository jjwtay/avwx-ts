import {
  createText,
  getChildren,
  isXmlText,
  type XmlNode,
  type XmlReplacement,
} from "@xmlez/adapter";

import { IWXXM } from "../namespaces.js";
import { oneInEach } from "./bulletin.js";
import { changed, childOf, isElement, isOfAwc, withChildren } from "./nodes.js";

/** AWC writes all cloud layers of a TAF in one `<layer>`. */
export const splitLayers: XmlReplacement = (cloud, { nameOf }) =>
  withChildren(
    cloud,
    getChildren(cloud).flatMap((node): readonly XmlNode[] =>
      isElement(node) && nameOf(node) === `{${IWXXM}}layer` ? oneInEach(node) : [node],
    ),
  );

/** In meters. A visibility of more has the operator `ABOVE`. */
const MOST_VISIBILITY = 11_000;

/**
 * AWC writes a visibility in a TAF a hundred times too large, but not one with an operator. A number
 * that can also be a real visibility is left out, since it would become dangerously wrong once AWC
 * corrects this: 8047 is for 80 meters now.
 */
export const repairTaf: XmlReplacement = (taf, names) =>
  isOfAwc(taf, names)
    ? changed(taf, (element) => {
        const visibility = childOf(element, "prevailingVisibility", names);
        if (
          visibility === undefined ||
          childOf(element, "prevailingVisibilityOperator", names) !== undefined
        ) {
          return element;
        }
        const [text] = getChildren(visibility);
        const meters = text !== undefined && isXmlText(text) ? Number(text["#text"]) : Number.NaN;
        const repaired =
          meters > MOST_VISIBILITY
            ? [withChildren(visibility, [createText(String(Math.round(meters / 100)))])]
            : [];
        return withChildren(
          element,
          getChildren(element).flatMap((node) => (node === visibility ? repaired : [node])),
        );
      })
    : undefined;
