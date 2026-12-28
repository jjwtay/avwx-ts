import { describe, expect, expectTypeOf, it } from "vitest";

import {
  icaoSymbol,
  type MapSymbol,
  pirepSymbol,
  stationSymbol,
  type SymbolMark,
  type SymbolText,
  weatherSymbol,
  windBarb,
} from "../src/index.js";

const marksOf = (symbol: MapSymbol | undefined): readonly SymbolMark[] => symbol?.marks ?? [];

const isText = (mark: SymbolMark): mark is SymbolText => mark.type === "text";

/** Where a mark puts a point of its own coordinates, rounded to thousandths. */
const place = ({ transform: [a, b, c, d, e, f] }: SymbolMark, x: number, y: number) =>
  [a * x + c * y + e, b * x + d * y + f].map((value) => Math.round(value * 1000) / 1000 + 0);

describe("the marks of a symbol", () => {
  it("are plain data, for a canvas without SVG", () => {
    const { marks } = pirepSymbol({ icing: [{ intensity: "?" }] });
    expectTypeOf(marks).toEqualTypeOf<readonly SymbolMark[]>();
    expect(JSON.parse(JSON.stringify(marks))).toEqual(marks);
    const [halo, lines] = marks;
    expect(halo).toEqual({
      type: "path",
      transform: [1, 0, 0, 1, 0, 0],
      data: expect.stringMatching(/^M/),
      stroke: "#ffffff",
      strokeWidth: 6,
    });
    expect(lines).toMatchObject({ stroke: "#525252", strokeWidth: 2.5, dashes: [1, 4] });
  });

  it("are the same drawing as the SVG, in the same order", () => {
    for (const symbol of [
      pirepSymbol({ turbulence: [{ intensity: "SEV" }], icing: [{ intensity: "MOD" }] }),
      weatherSymbol("VCTS -SN"),
      windBarb({ windSpeedKt: 65, windDirectionDeg: 40, windGustKt: 80 }),
      stationSymbol({ stationId: "KDEN", clouds: [{ cover: "SCT" }], windSpeedKt: 0 }),
      icaoSymbol({ hazard: "TROPOPAUSE", levelFtMsl: 38000, extreme: "high" }),
    ]) {
      const inSvg = [...(symbol?.svg ?? "").matchAll(/<path d="([^"]*)"|>([^<>]+)<\/text>/g)];
      const inMarks = marksOf(symbol).map((mark) => (isText(mark) ? mark.text : mark.data));
      expect(inMarks).toEqual(inSvg.map(([, data, text]) => data ?? text));
      expect(inMarks.length).toBeGreaterThan(1);
    }
  });

  it("are in pixels of the image, whatever its size", () => {
    const report = { turbulence: [{ intensity: "MOD" }], icing: [{ intensity: "MOD" }] };
    const last = marksOf(pirepSymbol(report, { size: 64 })).at(-1);
    // The second hazard starts at half of the width.
    expect(last && place(last, 0, 0)).toEqual([64, 0]);
    expect(last && place(last, 32, 32)).toEqual([128, 64]);
  });

  it("are turned with the wind", () => {
    const [barb] = marksOf(windBarb({ windDirectionDeg: 90, windSpeedKt: 10 }, { size: 320 }));
    // What is above the middle for wind from the north is at the right for wind from the east.
    expect(barb && place(barb, 80, 30)).toEqual([260, 160]);
  });

  it("have every step of a drawing that is in others", () => {
    const [, , near] = marksOf(weatherSymbol("BR VCTS", { size: 16 })).slice(2);
    expect(near && place(near, 0, 0)).toEqual([18.8, 2.8]);
    expect(near && place(near, 10, 10)).toEqual([25.3, 9.3]);
  });

  it("mirror a cyclone of the south", () => {
    const [mark] = marksOf(icaoSymbol({ hazard: "TC" }, { isSouthern: true }));
    expect(mark && place(mark, 0, 0)).toEqual([32, 0]);
    expect(mark && place(mark, 32, 5)).toEqual([0, 5]);
  });

  it("have texts with their font, and the edge that is drawn before them", () => {
    const { marks } = stationSymbol({ stationId: "K&N", temperatureC: 5 }, { units: "metric" });
    expect(marks.filter(isText)).toEqual([
      expect.objectContaining({ text: "5", align: "right", x: 67, y: 71 }),
      {
        type: "text",
        transform: [1, 0, 0, 1, 0, 0],
        text: "K&N",
        x: 93,
        y: 97,
        align: "left",
        font: "600 11px Helvetica, Arial, sans-serif",
        fill: "#111827",
        stroke: "#ffffff",
        strokeWidth: 3,
      },
    ]);
  });

  it("have colors as they were given", () => {
    const colors = { severe: "url('a&b')" };
    const { marks } = pirepSymbol({ turbulence: [{ intensity: "SEV" }] }, { colors });
    expect(marks).toContainEqual(expect.objectContaining({ stroke: "url('a&b')" }));
  });

  it("leave out a color that is `none`, which a canvas does not know", () => {
    const report = { turbulence: [{ intensity: "EXTM" }] };
    const symbols = [
      pirepSymbol(report, { colors: { halo: "none", extreme: " NONE " } }),
      stationSymbol({ stationId: "KDEN" }, { colors: { halo: "none", text: "none" } }),
    ];
    for (const { marks, svg } of symbols) {
      expect(svg).toMatch(/"none"/);
      expect(JSON.stringify(marks)).not.toMatch(/none/i);
    }
    const [, station] = symbols;
    const text = marksOf(station).find(isText);
    expect(text).toMatchObject({ text: "KDEN" });
    expect(text).not.toHaveProperty("fill");
    expect(text).not.toHaveProperty("stroke");
    expectTypeOf<SymbolText["fill"]>().toEqualTypeOf<string | undefined>();
    expectTypeOf<SymbolText["stroke"]>().toEqualTypeOf<string | undefined>();
  });
});
