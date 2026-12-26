import {
  createElement,
  getAttributes,
  getChildren,
  getTagName,
  type XmlElement,
  type XmlNames,
  type XmlReplacement,
} from "@xmlez/adapter";

import { AIXM, GML, IWXXM } from "../namespaces.js";
import { changed, childOf, isElement, isOfAwc, tagLike, withChildren } from "./nodes.js";

/** The start of the name of an object of AIXM. The names of its properties begin with a small letter. */
const AIXM_OBJECT = /^\{http:\/\/www\.aixm\.aero\/schema\/5\.1\.1\}[A-Z]/;

/** AWC writes the time of a SIGMET of the United States next to its `<TimeInstant>`. */
function repairTime(issueTime: XmlElement, { nameOf }: XmlNames): XmlElement {
  const children = getChildren(issueTime).filter(isElement);
  const [instant, position] = children;
  return instant !== undefined &&
    position !== undefined &&
    children.length === 2 &&
    nameOf(instant) === `{${GML}}TimeInstant` &&
    nameOf(position) === `{${GML}}timePosition`
    ? withChildren(issueTime, [withChildren(instant, [...getChildren(instant), position])])
    : issueTime;
}

/** `element` with the attributes that AWC leaves out: that a limit is in feet, and the `gml:id` of an object. */
function withDetails(element: XmlElement, names: XmlNames): XmlElement {
  const name = names.nameOf(element);
  const given = names.attributesOf(element);
  const isLimit = name === `{${AIXM}}upperLimit` || name === `{${AIXM}}lowerLimit`;
  const needsUnit = isLimit && given["uom"] === undefined && /^\d/.test(limitText(element));
  const needsId = AIXM_OBJECT.test(name) && given[`{${GML}}id`] === undefined;
  return needsUnit || needsId
    ? createElement(
        getTagName(element),
        {
          ...(needsUnit ? { uom: "FT" } : { "xmlns:gml": GML, "gml:id": "none" }),
          ...getAttributes(element),
        },
        getChildren(element),
      )
    : element;
}

/** The text of a limit, which can also be `GND`. */
function limitText(limit: XmlElement): string {
  const [text] = getChildren(limit);
  return text !== undefined && !isElement(text) ? text["#text"].trim() : "";
}

/** What AWC writes in another way in a SIGMET. Those of the United States have no unit of the air traffic services. */
export const repairSigmet: XmlReplacement = (sigmet, names) => {
  if (!isOfAwc(sigmet, names)) {
    return undefined;
  }
  const unit = "issuingAirTrafficServicesUnit";
  const repaired = changed(sigmet, (element) =>
    names.nameOf(element) === `{${IWXXM}}issueTime`
      ? repairTime(element, names)
      : withDetails(element, names),
  );
  return childOf(sigmet, unit, names) === undefined
    ? withChildren(repaired, [
        createElement(tagLike(sigmet, unit), { nilReason: "missing" }),
        ...getChildren(repaired),
      ])
    : repaired;
};
