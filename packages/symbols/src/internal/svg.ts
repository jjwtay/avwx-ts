/** Writes the elements of a symbol as SVG. */
import type { PathElement, Step, SymbolElement, TextElement } from "./elements.js";
import { TEXT } from "./text.js";
import { escaped } from "./xml.js";

function attribute(name: string, value: string | number | undefined): string {
  return value === undefined ? "" : ` ${name}="${escaped(String(value))}"`;
}

function transform(steps: readonly Step[] = []): string {
  const text = steps.map(([name, ...values]) => `${name}(${values.join(" ")})`).join(" ");
  return attribute("transform", text === "" ? undefined : text);
}

const path = ({ data, steps, fill, stroke, strokeWidth, dashes }: PathElement): string =>
  [
    `<path d="${data}"`,
    transform(steps),
    attribute("stroke", stroke),
    attribute("stroke-width", strokeWidth),
    attribute("fill", fill),
    attribute("stroke-dasharray", dashes?.join(" ")),
    "/>",
  ].join("");

const text = ({ text: content, x, y, align, color, halo }: TextElement): string =>
  [
    `<text x="${x}" y="${y}" text-anchor="${align}"`,
    ` font-family="${TEXT.family}" font-size="${TEXT.size}" font-weight="${TEXT.weight}"`,
    attribute("fill", color),
    attribute("stroke", halo),
    ` stroke-width="${TEXT.haloWidth}" paint-order="stroke">${escaped(content)}</text>`,
  ].join("");

export function svgOf(element: SymbolElement): string {
  switch (element.type) {
    case "path":
      return path(element);
    case "text":
      return text(element);
    case "group":
      return `<g${transform(element.steps)}>${element.content.map(svgOf).join("")}</g>`;
  }
}
