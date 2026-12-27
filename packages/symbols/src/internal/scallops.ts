import type { ScallopOptions } from "../types.js";

type Point = readonly [x: number, y: number];

const rounded = (value: number): number => Math.round(value * 100) / 100;

/** The points of `ring` that are as far from each other along it as each other, `count` of them. */
function evenly(ring: readonly Point[], count: number, length: number): readonly Point[] {
  const step = length / count;
  const points: Point[] = [];
  let behind = 0;
  for (const [index, [x, y]] of ring.entries()) {
    const [nextX, nextY] = ring[(index + 1) % ring.length] ?? [x, y];
    const side = Math.hypot(nextX - x, nextY - y);
    while (points.length < count && points.length * step < behind + side) {
      const part = (points.length * step - behind) / side;
      points.push([x + (nextX - x) * part, y + (nextY - y) * part]);
    }
    behind += side;
  }
  return points;
}

/**
 * Draws the edge of an area as small arcs to the outside, as the international charts have it around
 * areas of significant weather. Most maps cannot draw such a line themselves.
 *
 * @param ring - The positions of the edge in pixels, from the left and from the top, in either direction,
 * closed or not. A map gives them for its projection and zoom, so the path is only right until those
 * change.
 * @param options - The size of the arcs.
 * @returns The data of an SVG path, which `Path2D` of a canvas takes too. It is empty when there is no
 * area.
 *
 * @example
 * ```ts
 * import { scallopedPath } from "@avwx-ts/symbols";
 *
 * context.stroke(new Path2D(scallopedPath(ring.map((position) => project(position)))));
 * ```
 */
export function scallopedPath(ring: readonly Point[], { size = 12 }: ScallopOptions = {}): string {
  const sides = ring.map(([x, y], index) => {
    const [nextX, nextY] = ring[(index + 1) % ring.length] ?? [x, y];
    return { length: Math.hypot(nextX - x, nextY - y), area: x * nextY - nextX * y };
  });
  const area = sides.reduce((sum, side) => sum + side.area, 0);
  const length = sides.reduce((sum, side) => sum + side.length, 0);
  if (area === 0) {
    return "";
  }
  const points = evenly(ring, Math.max(3, Math.round(length / size)), length);
  const [first = [0, 0]] = points;
  // Down is positive, so that a positive area goes clockwise, and so does an arc to its outside.
  const sweep = area > 0 ? 1 : 0;
  const arcs = points.map(([x, y], index) => {
    const [endX, endY] = points[(index + 1) % points.length] ?? first;
    const radius = rounded(Math.hypot(endX - x, endY - y) * 0.55);
    return `A${radius} ${radius} 0 0 ${sweep} ${rounded(endX)} ${rounded(endY)}`;
  });
  return `M${rounded(first[0])} ${rounded(first[1])}${arcs.join("")}Z`;
}
