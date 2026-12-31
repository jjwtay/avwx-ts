/** What an advisory for space weather has in another way in the older versions. */
import {
  createElement,
  createText,
  getAttributes,
  getChildren,
  getTagName,
  type XmlElement,
  type XmlNames,
  type XmlReplacement,
} from "@xmlez/adapter";

import { GML, XLINK } from "../namespaces.js";
import { isElement, renamed, tagLike, withChildren } from "../repairs/nodes.js";
import { isOlder } from "./names.js";

const UNKNOWN = "http://codes.wmo.int/common/nil/unknown";

/** The effect and the intensity of a phenomenon, such as `…/SpaceWxPhenomena/HF_COM_MOD`. */
function readPhenomenon(phenomenon: XmlElement, { attributesOf }: XmlNames) {
  const href = attributesOf(phenomenon)[`{${XLINK}}href`] ?? "";
  const [, effect, intensity] = /\/(HF_COM|SATCOM|GNSS|RADIATION)_(MOD|SEV)$/.exec(href) ?? [];
  return { phenomenon, effect, intensity };
}

const regionsOf = (analysis: XmlElement, names: XmlNames): readonly XmlElement[] =>
  getChildren(analysis).filter((node) => isOlder(node, "region", names));

/** Whether `region` only says why there is none. */
const isNil = (region: XmlElement, { attributesOf }: XmlNames): boolean =>
  attributesOf(region)["nilReason"] !== undefined && !getChildren(region).some(isElement);

/**
 * `analysis` with its regions in one element with their intensity. When that is not known, the regions
 * stay as they are, so that they are told as what 2025-2 does not have.
 */
function withIntensity(
  analysis: XmlElement,
  intensity: string | undefined,
  names: XmlNames,
): XmlElement {
  const regions = regionsOf(analysis, names);
  const [first] = regions;
  if (first === undefined) {
    return analysis;
  }
  const others = getChildren(analysis).filter((node) => !isOlder(node, "region", names));
  if (regions.every((region) => isNil(region, names))) {
    return withChildren(analysis, [...others, renamed(first, "intensityAndRegion")]);
  }
  const tag = tagLike(analysis, "intensityAndRegion");
  if (intensity === undefined) {
    return withChildren(analysis, [
      ...others,
      createElement(tag, { nilReason: UNKNOWN }),
      ...regions,
    ]);
  }
  const id = names.attributesOf(analysis)[`{${GML}}id`];
  const both = createElement(
    tagLike(analysis, "SpaceWeatherIntensityAndRegion"),
    id === undefined ? {} : { "xmlns:gml": GML, "gml:id": `${id}.regions` },
    [createElement(tagLike(analysis, "intensity"), {}, [createText(intensity)]), ...regions],
  );
  return withChildren(analysis, [...others, createElement(tag, {}, [both])]);
}

/** The effects of `phenomena`, with those phenomena whose intensity is lost, so that it is told. */
function effectsOf(
  phenomena: readonly ReturnType<typeof readPhenomenon>[],
  isKept: boolean,
): readonly XmlElement[] {
  const effects = new Map(
    phenomena.flatMap(({ phenomenon, effect }) =>
      effect === undefined
        ? []
        : [[effect, createElement(tagLike(phenomenon, "effect"), {}, [createText(effect)])]],
    ),
  );
  return [...effects.values(), ...(isKept ? [] : phenomena.map(({ phenomenon }) => phenomenon))];
}

/**
 * A phenomenon became an effect, and its intensity went to the regions. When there are several, nothing
 * says which regions they are for, and without regions there is no place for it.
 */
export const convertSpaceWeather: XmlReplacement = (advisory, names) => {
  const phenomena = getChildren(advisory)
    .filter((node) => isOlder(node, "phenomenon", names))
    .map((node) => readPhenomenon(node, names));
  const intensities = new Set(phenomena.map(({ intensity }) => intensity));
  const [intensity] = intensities.size === 1 ? intensities : [];
  const hasRegions = getChildren(advisory)
    .filter((node) => isOlder(node, "analysis", names))
    .flatMap((analysis) => getChildren(analysis))
    .filter(isElement)
    .some((analysis) => regionsOf(analysis, names).some((region) => !isNil(region, names)));
  const others = getChildren(advisory).filter((node) => !isOlder(node, "phenomenon", names));
  return withChildren(advisory, [
    ...effectsOf(phenomena, intensity !== undefined && hasRegions),
    ...others.map((node) =>
      isOlder(node, "analysis", names)
        ? withChildren(
            node,
            getChildren(node).map((child) =>
              isElement(child) ? withIntensity(child, intensity, names) : child,
            ),
          )
        : node,
    ),
  ]);
};

/** The side of the earth where it is day has another code. */
export const convertLocation: XmlReplacement = (location) =>
  createElement(
    getTagName(location),
    Object.fromEntries(
      Object.entries(getAttributes(location)).map(([name, value]) => [
        name,
        value.replace(/\/DAYLIGHT_SIDE$/, "/DAYSIDE"),
      ]),
    ),
    getChildren(location),
  );
