/** The reports of a bulletin that are of another version of IWXXM, which the generated parsers do not know. */
import { getChildren, type XmlElement } from "@xmlez/adapter";

import { nameOf } from "./name-of.js";
import { COLLECT, IWXXM, isOfAnyVersion } from "./namespaces.js";
import { isElement } from "./repairs/nodes.js";

const isOfAnother = (name: string): boolean =>
  isOfAnyVersion(name) && !name.startsWith(`{${IWXXM}}`);

/** What is wrong with each report of `bulletin` that is of another version, by its path. */
export function otherVersionsIn(bulletin: XmlElement): ReadonlyMap<string, string> {
  const properties = getChildren(bulletin)
    .filter(isElement)
    .filter((node) => nameOf(node, bulletin) === `{${COLLECT}}meteorologicalInformation`);
  return new Map(
    properties.flatMap((property, index) => {
      const names = getChildren(property)
        .filter(isElement)
        .map((report) => nameOf(report, property, bulletin));
      return names[0] !== undefined && names.every(isOfAnother)
        ? [
            [
              `/MeteorologicalBulletin/meteorologicalInformation[${index}]`,
              `expected a report of <${IWXXM}>, got <${names[0]}>`,
            ] as const,
          ]
        : [];
    }),
  );
}
