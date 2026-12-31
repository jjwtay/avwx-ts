/** Heights with what they are measured from. */
import type { Report } from "../collection.js";
import { limitOf } from "./areas.js";
import { childrenOf, elementsIn, quantityIn, textIn, type XmlNode } from "./nodes.js";
import type { Quantity } from "./quantities.js";

/** The mean sea level, and the pressure of the standard atmosphere, which flight levels have. */
const FROM_SEA: ReadonlySet<string | undefined> = new Set([undefined, "MSL", "STD"]);

/**
 * A height above the sea in feet, and 0 for the ground. One that is measured from something else is
 * reported, since it is not known how high that is.
 */
export function heightOf(
  quantity: Quantity | undefined,
  reference: string | undefined,
  report: Report,
): number | undefined {
  const height = limitOf(quantity, report);
  if (height === undefined || height === 0 || FROM_SEA.has(reference)) {
    return height;
  }
  report(`has a height that is not above the sea, but above ${reference}`);
  return undefined;
}

/** The height of an `ElevatedLevel` in `nodes`. */
export function levelIn(nodes: readonly XmlNode[], report: Report): number | undefined {
  const level = elementsIn(nodes, "ElevatedLevel").flatMap(childrenOf);
  return heightOf(quantityIn(level, "elevation"), textIn(level, "verticalReference"), report);
}

/** The heights of an `ElevatedVolume` in `nodes`. */
export function levelsIn(nodes: readonly XmlNode[], report: Report) {
  const heightAt = (end: "lower" | "upper"): number | undefined =>
    heightOf(
      quantityIn(nodes, `${end}Elevation`),
      textIn(nodes, `${end}VerticalReference`),
      report,
    );
  return { baseFtMsl: heightAt("lower"), topFtMsl: heightAt("upper") };
}
