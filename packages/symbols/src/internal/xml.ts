import type { MapSymbol } from "../types.js";

const ENTITIES: Readonly<Record<string, string>> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
};

/** `text` for XML, inside an element or an attribute. */
export const escaped = (text: string): string =>
  text.replace(/[&<>"]/g, (one) => ENTITIES[one] ?? one);

export const capitalized = (text: string): string =>
  `${text.slice(0, 1).toUpperCase()}${text.slice(1)}`;

/** `changed` as text that does not depend on the order of its colors. */
export const colorKey = (changed: object): string =>
  JSON.stringify(Object.entries(changed).toSorted(([a], [b]) => (a < b ? -1 : 1)));

/** What `symbolOf` needs beside the content. */
interface Frame {
  readonly content: string;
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
  return {
    svg: [
      `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${size}"`,
      ` viewBox="0 0 ${gridWidth} ${gridHeight}"><title>${escaped(title)}</title>`,
      `<g fill="none" stroke-linecap="round" stroke-linejoin="round">${content}</g></svg>`,
    ].join(""),
    width,
    height: size,
    anchor: [(x * size) / gridHeight, (y * size) / gridHeight],
    key,
    label: title,
  };
}
