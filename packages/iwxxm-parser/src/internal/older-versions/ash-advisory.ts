/** What an advisory for volcanic ash has in another way in the older versions. */
import {
  createElement,
  getAttributes,
  getChildren,
  getTagName,
  type XmlReplacement,
} from "@xmlez/adapter";

import { renamed, withChildren } from "../repairs/nodes.js";
import { isOlder } from "./names.js";

/** The summit of the volcano became the elevation of the source. The color code has no place any more. */
export const convertAshAdvisory: XmlReplacement = (advisory, names) =>
  withChildren(
    advisory,
    getChildren(advisory).map((node) =>
      isOlder(node, "summitElevation", names) ? renamed(node, "sourceElevationAMSL") : node,
    ),
  );

/** That ash can be identified is said by giving its areas. */
export const convertAshStatus: XmlReplacement = (conditions, { attributesOf }) =>
  attributesOf(conditions)["status"] === "IDENTIFIABLE"
    ? createElement(
        getTagName(conditions),
        { ...getAttributes(conditions), status: "PROVIDED" },
        getChildren(conditions),
      )
    : undefined;
