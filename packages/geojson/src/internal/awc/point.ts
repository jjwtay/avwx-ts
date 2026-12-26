import type { Point, Position } from "geojson";

/**
 * The point of a report, or `undefined` when it has none. AWC writes -99.99 for both coordinates
 * when it does not know them.
 */
export function pointOf({
  latitude,
  longitude,
}: {
  readonly latitude?: number;
  readonly longitude?: number;
}): Point | undefined {
  return latitude === undefined || longitude === undefined || latitude < -90
    ? undefined
    : { type: "Point", coordinates: [longitude, latitude] };
}

/** An elevation in meters, or `undefined` for the 9999 that AWC writes when it does not know it. */
export function elevationOf({
  elevation_m,
}: {
  readonly elevation_m?: number;
}): number | undefined {
  return elevation_m === 9999 ? undefined : elevation_m;
}

/** The positions of an area or a line. */
export function positionsOf({
  point,
}: {
  readonly point: readonly { readonly longitude: number; readonly latitude: number }[];
}): readonly Position[] {
  return point.map(({ longitude, latitude }) => [longitude, latitude]);
}
