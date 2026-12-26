import type { PirepColors } from "../types.js";

/** The width and the height of the grid that glyphs are drawn on. */
export const GRID = 32;

/** The drawing of one hazard, without its color. */
export interface Glyph {
  /** Names the drawing in keys. */
  readonly id: string;
  /** What it means, as in the middle of a sentence. */
  readonly label: string;
  readonly color: Exclude<keyof PirepColors, "halo">;
  /** The lines, as the data of an SVG path. */
  readonly lines: string;
  /** What is filled too. */
  readonly filled?: string;
  readonly isDashed?: true;
}
