import { describe, expect, it } from "vitest";

import {
  icaoSymbol,
  type MapSymbol,
  type MarkTransform,
  pirepSymbol,
  stationSymbol,
  type SymbolMark,
  weatherSymbol,
  windBarb,
} from "../src/index.js";

/** What is drawn, in a form that the SVG and the marks can both be turned into. */
interface Drawn {
  readonly content: string | undefined;
  /** Where three points of its own coordinates are in the image, which is all that a transform does. */
  readonly points: readonly number[];
  readonly fill: string | undefined;
  readonly stroke: string | undefined;
  readonly strokeWidth: number | undefined;
  readonly dashes: string | undefined;
  readonly align: string | undefined;
  readonly font: string | undefined;
}

type Point = readonly [x: number, y: number];
type Move = (point: Point) => Point;

const POINTS: readonly Point[] = [
  [0, 0],
  [100, 0],
  [0, 100],
];

const rounded = (value: number): number => Math.round(value * 1000) / 1000 + 0;

const pointsOf = (move: Move, [x, y]: Point): readonly number[] =>
  POINTS.flatMap(([dx, dy]) => move([x + dx, y + dy])).map(rounded);

const moveOf =
  ([a, b, c, d, e, f]: MarkTransform): Move =>
  ([x, y]) => [a * x + c * y + e, b * x + d * y + f];

function drawnMark(mark: SymbolMark): Drawn {
  const isText = mark.type === "text";
  return {
    content: isText ? mark.text : mark.data,
    points: pointsOf(moveOf(mark.transform), isText ? [mark.x, mark.y] : [0, 0]),
    fill: mark.fill,
    stroke: mark.stroke,
    strokeWidth: mark.strokeWidth,
    dashes: isText ? undefined : mark.dashes?.join(" "),
    align: isText ? mark.align : undefined,
    font: isText ? mark.font : undefined,
  };
}

const attributesOf = (tag: string): ReadonlyMap<string, string> =>
  new Map(
    [...tag.matchAll(/([\w-]+)="([^"]*)"/g)].map(([, name = "", value = ""]) => [name, value]),
  );

/** One step of a `transform`, as the specification of SVG defines it. */
function stepOf(name: string, values: readonly number[]): Move {
  const [first = 0, second, third = 0] = values;
  switch (name) {
    case "translate":
      return ([x, y]) => [x + first, y + (second ?? 0)];
    case "scale":
      return ([x, y]) => [x * first, y * (second ?? first)];
    case "rotate": {
      const angle = (first * Math.PI) / 180;
      const [left, top] = [second ?? 0, third];
      return ([x, y]) => [
        left + (x - left) * Math.cos(angle) - (y - top) * Math.sin(angle),
        top + (x - left) * Math.sin(angle) + (y - top) * Math.cos(angle),
      ];
    }
    default:
      throw new Error(`This test does not know the transform ${name}`);
  }
}

/** `outer` after all steps of `transform`, of which the last is the first that is applied. */
const within = (outer: Move, transform = ""): Move =>
  [...transform.matchAll(/(\w+)\(([^)]*)\)/g)].reduce<Move>(
    (before, [, name = "", values = ""]) => {
      const step = stepOf(name, values.split(" ").map(Number));
      return (point) => before(step(point));
    },
    outer,
  );

const ALIGN: Readonly<Record<string, string>> = { start: "left", middle: "center", end: "right" };

const numberOf = (value: string | undefined): number | undefined =>
  value === undefined ? undefined : Number(value);

/** All paths and texts of an SVG, with the transforms of the groups that they are in. */
function drawnSvg({ svg, height }: MapSymbol): readonly Drawn[] {
  const [, , , gridHeight = 1] = (/viewBox="([^"]*)"/.exec(svg)?.[1] ?? "").split(" ").map(Number);
  const groups: Move[] = [([x, y]) => [(x * height) / gridHeight, (y * height) / gridHeight]];
  const drawn: Drawn[] = [];
  for (const [tag, letters] of svg.matchAll(/<\/g>|<g[^>]*>|<path[^>]*>|<text[^>]*>([^<]*)/g)) {
    const attributes = attributesOf(tag);
    const move = within(groups.at(-1) ?? ((point) => point), attributes.get("transform"));
    if (tag === "</g>") {
      groups.pop();
    } else if (tag.startsWith("<g")) {
      groups.push(move);
    } else {
      const isText = letters !== undefined;
      const [weight, size, family] = ["weight", "size", "family"].map((name) =>
        attributes.get(`font-${name}`),
      );
      drawn.push({
        content: letters ?? attributes.get("d"),
        points: pointsOf(move, [
          Number(attributes.get("x") ?? 0),
          Number(attributes.get("y") ?? 0),
        ]),
        fill: attributes.get("fill"),
        stroke: attributes.get("stroke"),
        strokeWidth: numberOf(attributes.get("stroke-width")),
        dashes: attributes.get("stroke-dasharray"),
        align: ALIGN[attributes.get("text-anchor") ?? ""],
        font: isText ? `${weight} ${size}px ${family}` : undefined,
      });
    }
  }
  return drawn;
}

const wind = { windSpeedKt: 65, windDirectionDeg: 40, windGustKt: 80 };
const jet = { hazard: "JETSTREAM", windSpeedKt: 130, levelFtMsl: 34000 };
const heights = { strongWindBaseFtMsl: 28000, strongWindTopFtMsl: 41000 };

const SYMBOLS: Readonly<Record<string, MapSymbol | undefined>> = {
  "a PIREP with two hazards": pirepSymbol(
    { turbulence: [{ intensity: "SEV" }], icing: [{ intensity: "?" }] },
    { size: 48 },
  ),
  "a PIREP of extreme turbulence": pirepSymbol({ turbulence: [{ intensity: "EXTM" }] }),
  "a PIREP without hazards": pirepSymbol({}),
  "weather, also near the station": weatherSymbol("VCTS -SN", { size: 40 }),
  wind: windBarb(wind, { size: 100 }),
  "wind of the south": windBarb(wind, { isSouthern: true }),
  "variable wind": windBarb({ windSpeedKt: 4, windIsVariable: true }),
  "calm wind": windBarb({ windSpeedKt: 0 }),
  "a station": stationSymbol(
    {
      ...wind,
      stationId: "KDEN",
      temperatureC: -3,
      dewpointC: -5,
      visibilitySm: 2,
      altimeterInHg: 29.92,
      weather: "-SN VCTS",
      clouds: [{ cover: "BKN" }],
      ceilingFtAgl: 900,
      flightCategory: "IFR",
    },
    { size: 200 },
  ),
  turbulence: icaoSymbol({ hazard: "TURB", qualifier: "SEV", baseFtMsl: 25000, topFtMsl: 39000 }),
  "a cyclone of the south": icaoSymbol({ hazard: "TC" }, { isSouthern: true, size: 50 }),
  "a volcano": icaoSymbol({ hazard: "VOLCANO" }),
  "a high tropopause": icaoSymbol({ hazard: "TROPOPAUSE", levelFtMsl: 38000, extreme: "high" }),
  "a low tropopause": icaoSymbol({ hazard: "TROPOPAUSE", levelFtMsl: 28000, extreme: "low" }),
  "a tropopause": icaoSymbol({ hazard: "TROPOPAUSE", levelFtMsl: 34000 }),
  "a jet stream": icaoSymbol({ ...jet, ...heights, windDirectionDeg: 250 }),
  "a jet stream of the south": icaoSymbol(
    { ...jet, ...heights, windDirectionDeg: 70 },
    { isSouthern: true },
  ),
};

describe("the marks and the SVG of a symbol", () => {
  it.each(Object.entries(SYMBOLS))("draw the same: %s", (_, symbol) => {
    expect(symbol).toBeDefined();
    if (symbol !== undefined) {
      expect(symbol.marks.length).toBeGreaterThan(1);
      expect(symbol.marks.map(drawnMark)).toEqual(drawnSvg(symbol));
    }
  });
});
