import type { Position } from "geojson";

/** The positions in a list of numbers of GML, which has the latitude first: IWXXM only has EPSG 4326. */
export function positionsIn(numbers: readonly number[] | undefined): readonly Position[] {
  return (numbers ?? []).flatMap((latitude, index, all) => {
    const longitude = all[index + 1];
    return index % 2 === 0 && longitude !== undefined ? [[longitude, latitude]] : [];
  });
}
