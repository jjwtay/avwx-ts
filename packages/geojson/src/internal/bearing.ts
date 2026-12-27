import type { Position } from "geojson";

import { unwrapped } from "./unwrapped.js";

/** On a map where a degree is as long to the east as to the north, at one latitude. */
type Vector = readonly [east: number, north: number];

const RADIANS = Math.PI / 180;

function vector([ax = 0, ay = 0]: Position, [bx = 0, by = 0]: Position): Vector {
  return [(bx - ax) * Math.cos(((ay + by) / 2) * RADIANS), by - ay];
}

const lengthOf = ([east, north]: Vector): number => Math.hypot(east, north);

/** `along` with the length 1. */
function unit(along: Vector): Vector {
  const length = lengthOf(along);
  return length === 0 ? [0, 0] : [along[0] / length, along[1] / length];
}

/** How much of the way from `a` to `b` is behind one at the place that is nearest to `place`: 0 to 1. */
function shareOf(a: Position, b: Position, place: Position): number {
  const [along, toPlace] = [vector(a, b), vector(a, place)];
  const square = lengthOf(along) ** 2;
  const share = square === 0 ? 0 : (along[0] * toPlace[0] + along[1] * toPlace[1]) / square;
  return Math.min(1, Math.max(0, share));
}

/**
 * The direction in which `line` goes at the place that is nearest to `place`, in whole degrees from true
 * north, or `undefined` when the line has no length. At a position of the line it is the middle of the
 * directions before and after it.
 */
export function bearingAt(line: readonly Position[], place: Position): number | undefined {
  const [first, ...positions] = unwrapped(line);
  if (first === undefined) {
    return undefined;
  }
  const parts = positions
    .map((end, index) => ({ start: positions[index - 1] ?? first, end }))
    .filter(({ start, end }) => lengthOf(vector(start, end)) > 0)
    .map(({ start, end }) => {
      const [, near = place] = unwrapped([start, place]);
      const share = shareOf(start, end, near);
      const nearest = start.map((value, axis) => value + ((end[axis] ?? value) - value) * share);
      return { along: unit(vector(start, end)), away: lengthOf(vector(nearest, near)) };
    });
  const least = Math.min(...parts.map(({ away }) => away));
  const [east, north] = parts
    .filter(({ away }) => away - least < 1e-9)
    .reduce(([x, y], { along }) => [x + along[0], y + along[1]], [0, 0]);
  return parts.length === 0
    ? undefined
    : (Math.round(Math.atan2(east, north) / RADIANS) + 360) % 360;
}
