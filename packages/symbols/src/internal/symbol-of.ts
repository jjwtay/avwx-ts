import type { MapSymbol } from "../types.js";
import type { SymbolElement } from "./elements.js";
import { svgOf } from "./svg.js";
import { marksOf } from "./symbol-marks.js";
import { capitalized, escaped } from "./xml.js";

/** What `symbolOf` needs beside the content. */
interface Frame {
  readonly content: readonly SymbolElement[];
  readonly label: string;
  readonly key: string;
  /** The height in pixels. */
  readonly size: number;
  /** The width and the height that the content is drawn on. */
  readonly grid: readonly [width: number, height: number];
  /** The point of the grid that lies on the place, or its middle. */
  readonly anchor?: readonly [x: number, y: number];
}

/** A whole image. */
export function symbolOf({ content, label, key, size, grid, anchor }: Frame): MapSymbol {
  const [gridWidth, gridHeight] = grid;
  const width = (size * gridWidth) / gridHeight;
  const [x, y] = anchor ?? [gridWidth / 2, gridHeight / 2];
  const title = capitalized(label);
  const scale = size / gridHeight;
  return {
    svg: [
      `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${size}"`,
      ` viewBox="0 0 ${gridWidth} ${gridHeight}"><title>${escaped(title)}</title>`,
      `<g fill="none" stroke-linecap="round" stroke-linejoin="round">${content.map(svgOf).join("")}</g></svg>`,
    ].join(""),
    marks: content.flatMap((element) => marksOf(element, [scale, 0, 0, scale, 0, 0])),
    width,
    height: size,
    anchor: [(x * size) / gridHeight, (y * size) / gridHeight],
    key,
    label: title,
  };
}
