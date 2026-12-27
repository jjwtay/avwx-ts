import type { Position } from "geojson";

import { unwrapped } from "./unwrapped.js";

/** How many lines there are from one position to the next. */
const STEPS = 8;
/** About 10 meters. */
const DIGITS = 4;

const rounded = (value: number): number => Number(value.toFixed(DIGITS));

/** From `a` at the time `from` to `b` at the time `to`, at `time`. */
function between(a: Position, b: Position, from: number, to: number, time: number): Position {
  const part = (time - from) / (to - from);
  const [ax = 0, ay = 0] = a;
  const [bx = 0, by = 0] = b;
  return [ax + (bx - ax) * part, ay + (by - ay) * part];
}

/** `a` seen from `b` on the other side: where a line would go on. */
const mirrored = ([ax = 0, ay = 0]: Position, [bx = 0, by = 0]: Position): Position => [
  2 * bx - ax,
  2 * by - ay,
];

/** The positions after `b` and before `c`, on a centripetal Catmull-Rom spline through all four. */
function bent(a: Position, b: Position, c: Position, d: Position): readonly Position[] {
  const times = [a, b, c, d].reduce<number[]>((all, [x = 0, y = 0], index, positions) => {
    const [beforeX = x, beforeY = y] = positions[index - 1] ?? [];
    return [...all, (all.at(-1) ?? 0) + Math.sqrt(Math.hypot(x - beforeX, y - beforeY))];
  }, []);
  const [ta = 0, tb = 0, tc = 0, td = 0] = times;
  return Array.from({ length: STEPS - 1 }, (_, index) => {
    const time = tb + ((tc - tb) * (index + 1)) / STEPS;
    const ab = between(a, b, ta, tb, time);
    const bc = between(b, c, tb, tc, time);
    const cd = between(c, d, tc, td, time);
    const [x = 0, y = 0] = between(
      between(ab, bc, ta, tc, time),
      between(bc, cd, tb, td, time),
      tb,
      tc,
      time,
    );
    return [rounded(x), rounded(y)];
  });
}

/**
 * A smooth line through all `positions`, whose longitudes do not jump. It is round where it ends too
 * when it ends where it starts. It never makes loops between two positions.
 *
 * The directions of the ends that a spline of GML has are not used: their length has no meaning that is
 * agreed on, and the example of WMO has placeholders.
 */
export function smooth(positions: readonly Position[]): readonly Position[] {
  const line = unwrapped(positions).filter(([x, y], index, all) => {
    const before = all[index - 1];
    return before === undefined || before[0] !== x || before[1] !== y;
  });
  const [first, last] = [line[0], line.at(-1)];
  if (first === undefined || last === undefined || line.length < 3) {
    return line;
  }
  const [firstX = 0, firstY = 0] = first;
  const [lastX = 0, lastY = 0] = last;
  // Around a pole it ends a turn away from where it starts.
  const isClosed = firstY === lastY && (lastX - firstX) % 360 === 0;
  const second = line[1] ?? first;
  const secondLast = line.at(-2) ?? last;
  const turn = lastX - firstX;
  const [secondX = 0, secondY = 0] = second;
  const [secondLastX = 0, secondLastY = 0] = secondLast;
  const before: Position = isClosed ? [secondLastX - turn, secondLastY] : mirrored(second, first);
  const after: Position = isClosed ? [secondX + turn, secondY] : mirrored(secondLast, last);
  return line.flatMap((position, index) => {
    const next = line[index + 1];
    return next === undefined
      ? [position]
      : [position, ...bent(line[index - 1] ?? before, position, next, line[index + 2] ?? after)];
  });
}
