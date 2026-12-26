import type { Position } from "geojson";

const EARTH_RADIUS_M = 6_371_008.8;
const RADIANS = Math.PI / 180;
/** How many sides are drawn for a circle. */
const SIDES = 72;

/** The positions of a circle around `center` on the earth as a sphere, whose longitudes do not jump. */
export function circleAround([x = 0, y = 0]: Position, radiusM: number): readonly Position[] {
  const distance = radiusM / EARTH_RADIUS_M;
  const latitude = y * RADIANS;
  return Array.from({ length: SIDES }, (_, index) => {
    const bearing = (index * 2 * Math.PI) / SIDES;
    const sine =
      Math.sin(latitude) * Math.cos(distance) +
      Math.cos(latitude) * Math.sin(distance) * Math.cos(bearing);
    const east = Math.atan2(
      Math.sin(bearing) * Math.sin(distance) * Math.cos(latitude),
      Math.cos(distance) - Math.sin(latitude) * sine,
    );
    return [x + east / RADIANS, Math.asin(sine) / RADIANS];
  });
}
