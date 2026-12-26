import type { MapSymbol, PirepColors } from "../types.js";
import { type Glyph, GRID } from "./glyph.js";
import { colorKey, escaped, symbolOf } from "./xml.js";

const LINE = 2.5;
const HALO = 6;

function drawn(glyph: Glyph, index: number, colors: PirepColors): string {
  const { lines, filled = "", isDashed, color } = glyph;
  const own = escaped(colors[color]);
  const dashes = isDashed ? ' stroke-dasharray="1 4"' : "";
  return [
    `<g transform="translate(${index * GRID})">`,
    `<path d="${lines}" stroke="${escaped(colors.halo)}" stroke-width="${HALO}"/>`,
    `<path d="${lines}" stroke="${own}" stroke-width="${LINE}"${dashes}/>`,
    filled === "" ? "" : `<path d="${filled}" fill="${own}"/>`,
    "</g>",
  ].join("");
}

/** One image of `glyphs` next to each other, whose middle lies on the place. */
export function imageOf(
  glyphs: readonly Glyph[],
  size: number,
  colors: PirepColors,
  changed: Partial<PirepColors>,
): MapSymbol {
  return symbolOf({
    content: glyphs.map((glyph, index) => drawn(glyph, index, colors)).join(""),
    label: glyphs.map(({ label }) => label).join(", "),
    key: ["pirep", glyphs.map(({ id }) => id).join("+"), size, colorKey(changed)].join("/"),
    size,
    grid: [GRID * glyphs.length, GRID],
  });
}
