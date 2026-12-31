/** Which version the reports had that were converted. */
import type { IwxxmDocument, IwxxmReport } from "@avwx-ts/iwxxm";
import { getAttributes, getChildren, type XmlDocument } from "@xmlez/adapter";

import { nameOf } from "../name-of.js";
import { COLLECT } from "../namespaces.js";
import { isElement } from "../repairs/nodes.js";
import { olderVersionOf } from "./names.js";

/** The identifier and the version of each report of `document`, in their order. */
function sourcesIn([root]: XmlDocument) {
  const isBulletin = nameOf(root) === `{${COLLECT}}MeteorologicalBulletin`;
  const reports = isBulletin
    ? getChildren(root)
        .filter(isElement)
        .flatMap((property) =>
          getChildren(property)
            .filter(isElement)
            .map((report) => [report, property, root] as const),
        )
    : [[root] as const];
  return reports.map(([report, ...parents]) => ({
    id: Object.entries(getAttributes(report)).find(([name]) => name.endsWith(":id"))?.[1],
    version: olderVersionOf(report, ...parents),
  }));
}

/**
 * `reports` with the version that each one has in `original`, the document before it was converted. They
 * have the same order. When some could not be read, those left are found by their identifier.
 */
export function withVersions(
  reports: readonly IwxxmReport[],
  original: XmlDocument,
): IwxxmDocument["reports"] {
  const sources = sourcesIn(original);
  return reports.map((report, index) => {
    const versions = new Set(
      (sources.length === reports.length
        ? sources.slice(index, index + 1)
        : sources.filter(({ id }) => id === report.id)
      ).map(({ version }) => version),
    );
    const [convertedFrom] = versions.size === 1 ? versions : [];
    return convertedFrom === undefined ? report : { ...report, convertedFrom };
  });
}
