/** Areas as RFC 7946 wants them: closed, counterclockwise around clockwise holes, and split at the antimeridian. */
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

/** The longitudes between the edges of the earth, less than half a turn apart. */
const BETWEEN = [90, 0, -90];

/**
 * `ring` with positions between the edges of the earth when it is a band around it, with corners at 180
 * and -180 only, as space weather has it. Otherwise those are the same place.
 */
function spread(ring: readonly Position[]): readonly Position[] {
  if (!ring.every(([x = 0]) => Math.abs(x) === TURN / 2)) {
    return ring;
  }
  return ring.flatMap(([x = 0, y = 0], index) => {
    const [nextX = 0] = ring[(index + 1) % ring.length] ?? [];
    const longitudes = x === nextX ? [] : BETWEEN.map((longitude) => longitude * Math.sign(x));
    return [[x, y], ...longitudes.map((longitude) => [longitude, y])];
  });
}

/**
 * `ring` with the pole that it goes around, if it does: it then ends a turn away from where it started.
 * `ring` is open and unwrapped.
 */
function withPole(ring: readonly Position[]): readonly Position[] {
  const [firstX = 0, firstY = 0] = ring[0] ?? [];
  const [lastX = 0] = ring.at(-1) ?? [];
  const turns = Math.round((firstX - lastX) / TURN);
  if (turns === 0) {
    return ring;
  }
  const pole = ring.reduce((sum, [, y = 0]) => sum + y, 0) < 0 ? -90 : 90;
  const end = firstX - turns * TURN;
  return [...ring, [end, firstY], [end, pole], [firstX, pole]];
}

/** The edge of an area, and then those of the holes in it, as they were given. */
export type Rings = readonly (readonly Position[])[];

/** An open ring whose longitudes do not jump, with the pole that it goes around. */
const straightened = (positions: readonly Position[]): readonly Position[] =>
  open(withPole(unwrapped(spread(open(positions)))));

const shifted = (ring: readonly Position[], turns: number): readonly Position[] =>
  ring.map(([x = 0, y = 0]) => [x + turns * TURN, y]);

/** The longitude between the most western and the most eastern position. */
function middleOf(ring: readonly Position[]): number {
  const longitudes = ring.map(([x = 0]) => x);
  return (Math.min(...longitudes) + Math.max(...longitudes)) / 2;
}

/** `hole` in the turn that `edge` is in, which it is never more than half a turn away from. */
const besides = (hole: readonly Position[], edge: readonly Position[]): readonly Position[] =>
  shifted(hole, Math.round((middleOf(edge) - middleOf(hole)) / TURN));

/** The part of `ring` that is in `turn`, with longitudes from -180 to 180, or `undefined` without one. */
function partIn(ring: readonly Position[], turn: number): Position[] | undefined {
  const middle = turn * TURN;
  const part = clipped(clipped(ring, middle - TURN / 2, 1), middle + TURN / 2, -1);
  return closed(part.map(([x = 0, y = 0]) => [x - middle, y]));
}

/** The part of `hole` that is in `turn`. It goes clockwise, as RFC 7946 wants it. */
function holeIn(hole: readonly Position[], turn: number): readonly Position[][] {
  const part = partIn(hole, turn);
  return part === undefined ? [] : [part.toReversed()];
}

/**
 * The polygons of one area: more than one when it crosses the antimeridian, none when it has no area.
 * Each has the holes that are in it, and a hole that crosses the antimeridian is cut there.
 */
function parts([edge = [], ...holes]: Rings): readonly Position[][][] {
  const ring = straightened(edge);
  if (ring.length < 3) {
    return [];
  }
  const inner = holes.map((hole) => besides(straightened(hole), ring));
  return turnsOf(ring).flatMap((turn) => {
    const part = partIn(ring, turn);
    return part === undefined ? [] : [[part, ...inner.flatMap((hole) => holeIn(hole, turn))]];
  });
}

/** The geometry of areas, or `undefined` when none of them has an area. */
export function polygonOf(areas: readonly Rings[]): Polygon | MultiPolygon | undefined {
  const [first, ...others] = areas.flatMap(parts);
  if (first === undefined) {
    return undefined;
  }
  return others.length === 0
    ? { type: "Polygon", coordinates: first }
    : { type: "MultiPolygon", coordinates: [first, ...others] };
}
