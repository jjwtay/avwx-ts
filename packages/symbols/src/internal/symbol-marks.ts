/** Turns the elements of a symbol into a flat list, for those who draw it without SVG. */
import type { MarkTransform, SymbolMark } from "../types.js";
import type { Step, SymbolElement } from "./elements.js";
import { TEXT } from "./text.js";

const FONT = `${TEXT.weight} ${TEXT.size}px ${TEXT.family}`;
const ALIGN = { start: "left", middle: "center", end: "right" } as const;

function matrixOf(step: Step): MarkTransform {
  switch (step[0]) {
    case "translate":
      return [1, 0, 0, 1, step[1], step[2]];
    case "scale":
      return [step[1], 0, 0, step[2], 0, 0];
    case "rotate": {
      const [, degrees, x, y] = step;
      const angle = degrees * (Math.PI / 180);
      const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
      return [cos, sin, -sin, cos, x - x * cos + y * sin, y - x * sin - y * cos];
    }
  }
}

/** First `inner`, and then `outer`. */
function after(outer: MarkTransform, inner: MarkTransform): MarkTransform {
  const [a, b, c, d, e, f] = outer;
  const [g, h, i, j, k, l] = inner;
  return [
    a * g + c * h,
    b * g + d * h,
    a * i + c * j,
    b * i + d * j,
    a * k + c * l + e,
    b * k + d * l + f,
  ];
}

const isShown = (color: string | undefined): color is string =>
  color !== undefined && color.trim().toLowerCase() !== "none";

const through = (transform: MarkTransform, steps: readonly Step[] = []): MarkTransform =>
  steps.map(matrixOf).reduce(after, transform);

/** The colors that are drawn. A canvas ignores `none`, and would draw with the color that it had before. */
const shown = (
  fill: string | undefined,
  stroke: string | undefined,
): Pick<SymbolMark, "fill" | "stroke"> => ({
  ...(isShown(fill) && { fill }),
  ...(isShown(stroke) && { stroke }),
});

/** The marks of `element`, whose own coordinates `transform` turns into pixels of the image. */
export function marksOf(element: SymbolElement, transform: MarkTransform): readonly SymbolMark[] {
  switch (element.type) {
    case "path": {
      const { steps, fill, stroke, ...path } = element;
      return [{ ...path, ...shown(fill, stroke), transform: through(transform, steps) }];
    }
    case "text": {
      const { type, text, x, y, align, color, halo } = element;
      return [
        {
          type,
          transform,
          text,
          x,
          y,
          align: ALIGN[align],
          font: FONT,
          ...shown(color, halo),
          strokeWidth: TEXT.haloWidth,
        },
      ];
    }
    case "group": {
      const inside = through(transform, element.steps);
      return element.content.flatMap((one) => marksOf(one, inside));
    }
  }
}
