import { escaped } from "./xml.js";

const TWO_DIGITS = 100;
const rounded = (value: number): number => Math.round(value * TWO_DIGITS) / TWO_DIGITS;

/** The element for `text`, whose middle has the height `y`. */
export function textAt(
  text: string,
  [x, y]: readonly [number, number],
  align: "start" | "middle" | "end",
  { text: color, halo }: { readonly text: string; readonly halo: string },
): string {
  return [
    `<text x="${rounded(x)}" y="${rounded(y + 4)}" text-anchor="${align}"`,
    ' font-family="Helvetica, Arial, sans-serif" font-size="11" font-weight="600"',
    ` fill="${escaped(color)}" stroke="${escaped(halo)}" stroke-width="3" paint-order="stroke">`,
    `${escaped(text)}</text>`,
  ].join("");
}
