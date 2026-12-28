import type { MapSymbol, PirepColors } from "../types.js";
import { type Glyph, GRID } from "./glyph.js";
import { groupOf, pathOf, type SymbolElement } from "./elements.js";
import { symbolOf } from "./symbol-of.js";
import { colorKey } from "./xml.js";

const LINE = 2.5;
const HALO = 6;

function drawn(glyph: Glyph, index: number, colors: PirepColors): SymbolElement {
  const { lines, filled = "", isDashed, color } = glyph;
  const own = colors[color];
  return groupOf(
    [["translate", index * GRID, 0]],
    [
      pathOf(lines, { stroke: colors.halo, strokeWidth: HALO }),
      pathOf(lines, { stroke: own, strokeWidth: LINE, ...(isDashed && { dashes: [1, 4] }) }),
      ...(filled === "" ? [] : [pathOf(filled, { fill: own })]),
    ],
  );
}

/** One image of `glyphs` next to each other, whose middle lies on the place. */
export function imageOf(
  glyphs: readonly Glyph[],
  size: number,
  colors: PirepColors,
  changed: Partial<PirepColors>,
): MapSymbol {
  return symbolOf({
    content: glyphs.map((glyph, index) => drawn(glyph, index, colors)),
    label: glyphs.map(({ label }) => label).join(", "),
    key: ["pirep", glyphs.map(({ id }) => id).join("+"), size, colorKey(changed)].join("/"),
    size,
    grid: [GRID * glyphs.length, GRID],
  });
}
