/** The older versions of IWXXM, and the names of their elements. */
import type { OlderIwxxmVersion } from "@avwx-ts/iwxxm";
import type { XmlElement, XmlNames, XmlNode } from "@xmlez/adapter";

import { nameOf } from "../name-of.js";
import { isElement } from "../repairs/nodes.js";

/** The versions that are converted, by their namespaces. IWXXM 2.1 is too different. */
export const OLDER_VERSIONS: ReadonlyMap<string, OlderIwxxmVersion> = new Map(
  (["3.0", "2021-2", "2023-1"] as const).map((version) => [
    `http://icao.int/iwxxm/${version}`,
    version,
  ]),
);

const splitName = (name: string): readonly [namespace: string, local: string] => {
  const end = name.lastIndexOf("}");
  return [name.slice(1, Math.max(end, 1)), name.slice(end + 1)];
};

/** The version that an element is of, when it is an older one. */
export const olderVersionOf = (
  element: XmlElement,
  ...parents: readonly XmlElement[]
): OlderIwxxmVersion | undefined => OLDER_VERSIONS.get(splitName(nameOf(element, ...parents))[0]);

/** Whether `node` is the element `name` of an older version. */
export function isOlder(node: XmlNode, name: string, names: XmlNames): node is XmlElement {
  if (!isElement(node)) {
    return false;
  }
  const [namespace, local] = splitName(names.nameOf(node));
  return local === name && OLDER_VERSIONS.has(namespace);
}
