import type { SymbolColors } from "../types.js";
import type { Drawn } from "./frames.js";
import { textAt } from "./text.js";
import { escaped } from "./xml.js";

const GRID = 120;
const MIDDLE = GRID / 2;
const PENNANT = 8;
const FEATHER = 4.5;
const HEIGHT = 13;
/** How far the end of a feather is behind its foot. */
const LEAN = 5;
/** From the line to the first text, and to the second. */
const TEXTS = [13, 25] as const;

/** The marks for `speed` on a line that goes to the right through 0, 0, with their middle there. */
function marks(speed: number, side: 1 | -1): { readonly path: string; readonly half: number } {
  const rounded = Math.round(speed / 5) * 5;
  const pennants = Math.floor(rounded / 50);
  const feathers = Math.floor((rounded % 50) / 10);
  const hasHalf = rounded % 10 === 5;
  const count = feathers + (hasHalf ? 1 : 0);
  const space = pennants > 0 && count > 0 ? LEAN : 0;
  const half = (pennants * PENNANT + space + count * FEATHER) / 2;
  const afterPennants = pennants * PENNANT + space - half;
  return {
    half,
    path: [
      ...Array.from({ length: pennants }, (_, index) => {
        const x = index * PENNANT - half;
        return `M${x} 0L${x + PENNANT / 2} ${-side * HEIGHT}L${x + PENNANT} 0Z`;
      }),
      ...Array.from({ length: count }, (_, index) => {
        const x = afterPennants + (index + 1) * FEATHER;
        const share = index < feathers ? 1 : 0.5;
        return `M${x} 0l${-LEAN * share} ${-side * HEIGHT * share}`;
      }),
    ].join(""),
  };
}

/**
 * The wind on a jet stream: pennants of 50 knots and feathers of 10 on its axis, to the left of where it
 * goes, or to the right in the south. The texts are on the other side, and never upside down.
 */
export function jetWind(
  {
    from,
    speed,
    texts,
  }: {
    readonly from: number;
    readonly speed: number;
    readonly texts: readonly string[];
  },
  { lines, halo }: SymbolColors,
  isSouthern: boolean,
): Drawn {
  const side = isSouthern ? -1 : 1;
  const { path, half } = marks(speed, side);
  // Wind from 270 degrees goes to the right. Turns are from -179 to 180 degrees.
  const turned = ((from + 90 + 179) % 360) - 179;
  const isTurnedOver = turned > 90 || turned <= -90;
  const upright = isTurnedOver ? turned - 180 * Math.sign(turned) : turned;
  const isBelow = (side === 1) !== isTurnedOver;
  const ordered = isBelow ? texts : texts.toReversed();
  const color = escaped(lines);
  const axis = `M${-half - 6} 0H${half + 6}`;
  return {
    content: [
      `<g transform="rotate(${turned} ${MIDDLE} ${MIDDLE}) translate(${MIDDLE} ${MIDDLE})">`,
      `<path d="${axis}${path}" stroke="${escaped(halo)}" stroke-width="7"/>`,
      `<path d="${axis}" stroke="${color}" stroke-width="4"/>`,
      `<path d="${path}" stroke="${color}" stroke-width="1.5" fill="${color}"/></g>`,
      ...ordered.map(
        (text, index) =>
          `<g transform="rotate(${upright} ${MIDDLE} ${MIDDLE})">${textAt(
            text,
            [
              MIDDLE,
              MIDDLE + (isBelow ? (TEXTS[index] ?? 0) : -(TEXTS[ordered.length - 1 - index] ?? 0)),
            ],
            "middle",
            { text: lines, halo },
          )}</g>`,
      ),
    ].join(""),
    grid: [GRID, GRID],
  };
}
