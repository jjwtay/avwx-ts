/** Heights and speeds in frames, as the sheet of notations has them. */
import type { SymbolColors } from "../types.js";
import { textAt } from "./text.js";
import { escaped } from "./xml.js";

/** What an image has, and the width and the height of the grid that it is drawn on. */
export interface Drawn {
  readonly content: string;
  readonly grid: readonly [width: number, height: number];
}

/** A closed line with `texts` in it, each with the height of its middle. */
function frame(
  path: string,
  grid: Drawn["grid"],
  texts: readonly (readonly [text: string, y: number])[],
  { lines, halo }: SymbolColors,
): Drawn {
  const colors = { text: lines, halo };
  return {
    content: [
      `<path d="${path}" fill="${escaped(halo)}" stroke="${escaped(halo)}" stroke-width="4"/>`,
      `<path d="${path}" stroke="${escaped(lines)}" stroke-width="1.5"/>`,
      ...texts.map(([text, y]) => textAt(text, [grid[0] / 2, y], "middle", colors)),
    ].join(""),
    grid,
  };
}

/** A rectangle that is as wide as `text`. */
export function boxed(text: string, colors: SymbolColors): Drawn {
  const width = text.length * 7 + 12;
  return frame(`M2 2H${width - 2}V20H2Z`, [width, 22], [[text, 11]], colors);
}

/** A pentagon that points up for a high point, and down for a low one. */
export const pointed = (text: string, extreme: "high" | "low", colors: SymbolColors): Drawn =>
  extreme === "high"
    ? frame(
        "M2 12 18 2 34 12V36H2Z",
        [36, 38],
        [
          ["H", 15],
          [text, 27],
        ],
        colors,
      )
    : frame(
        "M2 2H34V26L18 36 2 26Z",
        [36, 38],
        [
          [text, 11],
          ["L", 23],
        ],
        colors,
      );

export const inDiamond = (text: string, colors: SymbolColors): Drawn =>
  frame("M19 2 36 19 19 36 2 19Z", [38, 38], [[text, 19]], colors);
