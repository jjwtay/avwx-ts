import {
  createElement,
  createText,
  getAttributes,
  getChildren,
  getTagName,
  isXmlText,
  type XmlElement,
  type XmlNames,
  type XmlReplacement,
} from "@xmlez/adapter";

import { GML, IWXXM, XSI } from "../namespaces.js";
import { changed, childOf, isElement, isOfAwc, tagLike, withChildren } from "./nodes.js";

const textOf = (element: XmlElement | undefined): string =>
  element === undefined
    ? ""
    : getChildren(element)
        .map((node) => (isXmlText(node) ? node["#text"] : ""))
        .join("")
        .trim();

/** `text` with its two numbers the other way round, unless the second can only be a longitude. */
function latitudeFirst(text: string): string {
  const [first, second, ...others] = text.split(/\s+/);
  return first === undefined ||
    second === undefined ||
    others.length > 0 ||
    Math.abs(Number(second)) > 90
    ? text
    : `${second} ${first}`;
}

const missing = (tag: string, attributes: Readonly<Record<string, string>> = {}): XmlElement =>
  createElement(tag, {
    ...attributes,
    "xmlns:xsi": XSI,
    "xsi:nil": "true",
    nilReason: "missing",
  });

/** The measures of an observation that the schema requires, and that AWC writes without a value. */
const MEASURES: ReadonlySet<string> = new Set(
  ["airTemperature", "dewpointTemperature", "qnh"].map((name) => `{${IWXXM}}${name}`),
);

/** Values that are not known say so, or else the whole observation would be left out. */
function repairObservation(observation: XmlElement, names: XmlNames): XmlElement {
  const children = getChildren(observation).map((node) =>
    isElement(node) &&
    MEASURES.has(names.nameOf(node)) &&
    textOf(node) === "" &&
    names.attributesOf(node)[`{${XSI}}nil`] === undefined
      ? missing(getTagName(node), getAttributes(node))
      : node,
  );
  const absent = [
    ...["airTemperature", "dewpointTemperature", "qnh"].map((name) => [name, { uom: "N/A" }]),
    ["surfaceWind", {}],
  ] as readonly (readonly [string, Readonly<Record<string, string>>])[];
  return withChildren(observation, [
    ...children,
    ...absent
      .filter(([name]) => childOf(observation, name, names) === undefined)
      .map(([name, attributes]) => missing(tagLike(observation, name), attributes)),
  ]);
}

/** A wind from 0 degrees is one from changing directions: that from the north is from 360. */
function repairWind(wind: XmlElement, names: XmlNames): XmlElement {
  const direction = childOf(wind, "meanWindDirection", names);
  const speed = Number(textOf(childOf(wind, "meanWindSpeed", names)));
  return direction !== undefined && textOf(direction) === "0" && speed > 0
    ? createElement(
        getTagName(wind),
        { ...getAttributes(wind), variableWindDirection: "true" },
        getChildren(wind).filter((node) => node !== direction),
      )
    : wind;
}

/** The vertical visibility is in a `<base>`, as that of a layer of clouds. */
function repairVerticalVisibility(visibility: XmlElement, names: XmlNames): XmlElement {
  const base = childOf(visibility, "base", names);
  return base === undefined
    ? visibility
    : createElement(getTagName(visibility), getAttributes(base), getChildren(base));
}

/** What AWC writes in another way than the schema in a METAR or SPECI. The position has the longitude first. */
export const repairMetar: XmlReplacement = (metar, names) =>
  isOfAwc(metar, names)
    ? changed(metar, (element) => {
        switch (names.nameOf(element)) {
          case `{${GML}}pos`:
            return withChildren(element, [createText(latitudeFirst(textOf(element)))]);
          case `{${IWXXM}}MeteorologicalAerodromeObservation`:
            return repairObservation(element, names);
          case `{${IWXXM}}AerodromeSurfaceWind`:
            return repairWind(element, names);
          case `{${IWXXM}}verticalVisibility`:
            return repairVerticalVisibility(element, names);
          default:
            return element;
        }
      })
    : undefined;
