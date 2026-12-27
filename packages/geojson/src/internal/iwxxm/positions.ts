import type { Position } from "geojson";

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
