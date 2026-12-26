/** Areas as RFC 7946 wants them: closed, counterclockwise, and split at the antimeridian. */
import type { MultiPolygon, Polygon, Position } from "geojson";

import { crossing } from "./crossing.js";
import { TURN, turnsOf, unwrapped } from "./unwrapped.js";

const isSame = (a: Position, b: Position | undefined): boolean =>
  a[0] === b?.[0] && a[1] === b?.[1];

/** `ring` without positions that repeat the one before, and without the last when it closes the ring. */
function open(ring: readonly Position[]): readonly Position[] {
  const distinct = ring.filter((position, index) => !isSame(position, ring[index - 1]));
  const [first] = distinct;
  return first !== undefined && distinct.length > 1 && isSame(first, distinct.at(-1))
    ? distinct.slice(0, -1)
    : distinct;
}

/** Twice the area of an open ring, which is negative when it goes clockwise. */
function doubleArea(ring: readonly Position[]): number {
  return ring.reduce((sum, [x = 0, y = 0], index) => {
    const [nextX = 0, nextY = 0] = ring[(index + 1) % ring.length] ?? [];
    return sum + x * nextY - nextX * y;
  }, 0);
}

/** The part of an open ring on one side of the longitude `x`: `side` is 1 for the east, -1 for the west. */
function clipped(ring: readonly Position[], x: number, side: 1 | -1): readonly Position[] {
  const isInside = ([longitude = 0]: Position): boolean => (longitude - x) * side >= 0;
  return ring.flatMap((position, index) => {
    const next = ring[(index + 1) % ring.length] ?? position;
    const own = isInside(position) ? [position] : [];
    return isInside(position) === isInside(next) ? own : [...own, crossing(position, next, x)];
  });
}

/** `ring` closed and counterclockwise, or `undefined` when it has no area. It starts where it did. */
function closed(ring: readonly Position[]): Position[] | undefined {
  const [first, ...others] = open(ring);
  const area = first === undefined ? 0 : doubleArea([first, ...others]);
  if (first === undefined || area === 0) {
    return undefined;
  }
  return [first, ...(area > 0 ? others : others.toReversed()), first];
}

/** The rings of one area: more than one when it crosses the antimeridian, none when it has no area. */
function parts(positions: readonly Position[]): readonly Position[][] {
  const ring = open(unwrapped(open(positions)));
  if (ring.length < 3) {
    return [];
  }
  return turnsOf(ring).flatMap((turn) => {
    const shift = turn * TURN;
    const part = clipped(clipped(ring, shift - TURN / 2, 1), shift + TURN / 2, -1);
    const moved = closed(part.map(([x = 0, y = 0]) => [x - shift, y]));
    return moved === undefined ? [] : [moved];
  });
}

/** The geometry of areas without holes, or `undefined` when none of them has an area. */
export function polygonOf(
  areas: readonly (readonly Position[])[],
): Polygon | MultiPolygon | undefined {
  const [first, ...others] = areas.flatMap(parts).map((ring) => [ring]);
  if (first === undefined) {
    return undefined;
  }
  return others.length === 0
    ? { type: "Polygon", coordinates: first }
    : { type: "MultiPolygon", coordinates: [first, ...others] };
}
