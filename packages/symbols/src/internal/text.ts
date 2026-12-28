import type { TextElement } from "./elements.js";

/** How all texts are written. */
export const TEXT = {
  family: "Helvetica, Arial, sans-serif",
  size: 11,
  weight: 600,
  haloWidth: 3,
} as const;

const TWO_DIGITS = 100;
const rounded = (value: number): number => Math.round(value * TWO_DIGITS) / TWO_DIGITS;

/** The element for `text`, whose middle has the height `y`. */
export const textAt = (
  text: string,
  [x, y]: readonly [number, number],
  align: TextElement["align"],
  { text: color, halo }: { readonly text: string; readonly halo: string },
): TextElement => ({
  type: "text",
  text,
  x: rounded(x),
  y: rounded(y + 4),
  align,
  color,
  halo,
});
