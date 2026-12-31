import type { Position } from "geojson";

import type { Report } from "../collection.js";
import type { Rings } from "../polygons.js";

/** The positions in a list of numbers of GML, which has the latitude first: IWXXM only has EPSG 4326. */
export function positionsIn(numbers: readonly number[] | undefined): readonly Position[] {
  return (numbers ?? []).flatMap((latitude, index, all) => {
    const longitude = all[index + 1];
    return index % 2 === 0 && longitude !== undefined ? [[longitude, latitude]] : [];
  });
}

/** Whether `position` is on the earth. Some write 9999 for a position that is not known. */
export const isOnEarth = ([x = 0, y = 0]: Position): boolean =>
  Math.abs(x) <= 360 && Math.abs(y) <= 90;

/** `positions`, or none when one of them is not on the earth, which is then reported. */
export function onEarth(positions: readonly Position[], report: Report): readonly Position[] {
  if (positions.every(isOnEarth)) {
    return positions;
  }
  report("has a position that is not on the earth");
  return [];
}

/** The rings of an area, without the holes that are not on the earth. It has none when its edge is not. */
export function ringsOnEarth(
  edge: readonly Position[],
  holes: readonly (readonly Position[])[],
  report: Report,
): Rings {
  const inside = holes.filter((hole) => {
    const isKnown = hole.every(isOnEarth);
    if (!isKnown) {
      report("has a hole with a position that is not on the earth, which is filled");
    }
    return isKnown;
  });
  return [onEarth(edge, report), ...inside];
}
