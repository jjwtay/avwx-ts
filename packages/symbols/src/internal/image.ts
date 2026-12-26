import type { MapSymbol, PirepColors } from "../types.js";
import { type Glyph, GRID } from "./glyph.js";

const LINE = 2.5;
const HALO = 6;

const ENTITIES: Readonly<Record<string, string>> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
};

/** `text` for an attribute of XML. */
const escaped = (text: string): string => text.replace(/[&<>"]/g, (one) => ENTITIES[one] ?? one);

const capitalized = (text: string): string => `${text.slice(0, 1).toUpperCase()}${text.slice(1)}`;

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
  const width = size * glyphs.length;
  const label = capitalized(glyphs.map((glyph) => glyph.label).join(", "));
  const others = Object.entries(changed).toSorted(([a], [b]) => (a < b ? -1 : 1));
  return {
    svg: [
      `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${size}"`,
      ` viewBox="0 0 ${GRID * glyphs.length} ${GRID}">`,
      `<title>${label}</title>`,
      '<g fill="none" stroke-linecap="round" stroke-linejoin="round">',
      ...glyphs.map((glyph, index) => drawn(glyph, index, colors)),
      "</g></svg>",
    ].join(""),
    width,
    height: size,
    anchor: [width / 2, size / 2],
    key: [
      "pirep",
      glyphs.map(({ id }) => id).join("+"),
      size,
      ...others.map(([name, color]) => `${name}=${color}`),
    ].join("/"),
    label,
  };
}
