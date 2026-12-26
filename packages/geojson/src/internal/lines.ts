/** Lines as RFC 7946 wants them: split at the antimeridian. */
import type { LineString, MultiLineString, Position } from "geojson";

import { crossing } from "./crossing.js";
import { TURN, unwrapped } from "./unwrapped.js";

/** The part of the earth that the middle between two positions is in. */
const turnBetween = ([ax = 0]: Position, [bx = 0]: Position): number =>
  Math.floor(((ax + bx) / 2 + TURN / 2) / TURN);

/** The geometry of a line, or `undefined` when it has less than two positions. */
export function lineOf(positions: readonly Position[]): LineString | MultiLineString | undefined {
  const line = unwrapped(positions);
  const parts: { readonly turn: number; readonly positions: Position[] }[] = [];
  for (const [index, end] of line.entries()) {
    const start = line[index - 1];
    if (start === undefined) {
      continue;
    }
    for (const [from, to] of splitAtEdges(start, end)) {
      const turn = turnBetween(from, to);
      const last = parts.at(-1);
      if (last?.turn === turn) {
        last.positions.push(to);
      } else {
        parts.push({ turn, positions: [from, to] });
      }
    }
  }
  const [first, ...others] = parts.map(({ turn, positions: part }) =>
    part.map(([x = 0, y = 0]): Position => [x - turn * TURN, y]),
  );
  if (first === undefined) {
    return undefined;
  }
  return others.length === 0
    ? { type: "LineString", coordinates: first }
    : { type: "MultiLineString", coordinates: [first, ...others] };
}

/** The line from `a` to `b` in two, when it crosses the antimeridian. It is at most half a turn long. */
function splitAtEdges(a: Position, b: Position): readonly (readonly [Position, Position])[] {
  const [ax = 0] = a;
  const [bx = 0] = b;
  const edge = Math.ceil((Math.min(ax, bx) - TURN / 2) / TURN) * TURN + TURN / 2;
  if (edge <= Math.min(ax, bx) || edge >= Math.max(ax, bx)) {
    return [[a, b]];
  }
  const middle = crossing(a, b, edge);
  return [
    [a, middle],
    [middle, b],
  ];
}
