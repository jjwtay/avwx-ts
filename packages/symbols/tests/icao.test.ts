import { describe, expect, it } from "vitest";

import { icaoStyle, icaoSymbol, pirepSymbol, scallopedPath } from "../src/index.js";

const jet = (more: object) =>
  icaoSymbol({
    hazard: "JETSTREAM",
    windSpeedKt: 135,
    windDirectionDeg: 270,
    levelFtMsl: 32000,
    ...more,
  })?.svg ?? "";

describe("icaoSymbol", () => {
  it.each([
    [{ hazard: "TC", qualifier: "FRITZ" }, "Tropical cyclone, FRITZ"],
    [{ hazard: "VOLCANO", qualifier: "ETNA" }, "Volcanic eruption, ETNA"],
    [{ hazard: "RDOACT CLD" }, "Radioactive cloud"],
    [{ hazard: "SS", qualifier: "HVY" }, "Heavy sandstorm"],
    [{ hazard: "DS" }, "Duststorm"],
    [{ hazard: "TURB", qualifier: "MOD" }, "Moderate turbulence"],
    [{ hazard: "TURB", qualifier: "MOD OCNL SEV" }, "Moderate occasional severe turbulence"],
    [{ hazard: "ICE", qualifier: "SEV" }, "Severe icing"],
    [{ hazard: "MTW", qualifier: "SEV" }, "Severe mountain waves"],
    [{ hazard: "MT_OBSC" }, "Mountains hidden"],
    [{ hazard: "SFC_WND", windSpeedKt: 40 }, "Strong surface wind, 40 kt"],
    [{ hazard: "FZLVL", levelFtMsl: 10000 }, "Freezing level, 10,000 ft"],
    [{ hazard: "TROPOPAUSE", levelFtMsl: 38000 }, "Tropopause, 38,000 ft"],
    [
      { hazard: "TROPOPAUSE", levelFtMsl: 46000, extreme: "high" },
      "High point of the tropopause, 46,000 ft",
    ],
    [
      { hazard: "JETSTREAM", windSpeedKt: 120, windDirectionDeg: 270, levelFtMsl: 32000 },
      "Jet stream, wind from 270° at 120 kt, 32,000 ft",
    ],
  ] as const)("draws %o", (weather, label) => {
    const symbol = icaoSymbol(weather);
    expect(symbol?.label).toBe(label);
    expect(symbol?.svg).toContain(`<title>${label}</title>`);
    expect(symbol?.svg).toMatch(/^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"[^]*<\/svg>$/);
    expect(symbol?.svg).not.toMatch(/NaN|undefined/);
  });

  it("has no symbol for what the sheet of notations has none for", () => {
    for (const weather of [
      {},
      { hazard: "CB", qualifier: "ISOL EMBD" },
      { hazard: "TURB" },
      { hazard: "TURB", qualifier: "LGT" },
      { hazard: "ICE", qualifier: "LGT" },
      { hazard: "TROPOPAUSE" },
      { hazard: "FZLVL" },
      { hazard: "SFC_WND" },
      // The axis of a jet stream, and not the wind on it.
      { hazard: "JETSTREAM" },
      { hazard: "HF COM", qualifier: "SEV" },
    ]) {
      expect(icaoSymbol(weather)).toBeUndefined();
    }
  });

  it("has the shape of PIREPs for turbulence, in one color", () => {
    const svg = icaoSymbol({ hazard: "TURB", qualifier: "SEV" })?.svg ?? "";
    const lines = /d="([^"]+)"/.exec(svg)?.[1] ?? "none";
    expect(pirepSymbol({ turbulence: [{ intensity: "SEV" }] }).svg).toContain(lines);
    expect(svg).toContain('stroke="#1f2937"');
  });

  it("puts the dot at the foot of a volcano on the place", () => {
    const volcano = icaoSymbol({ hazard: "VOLCANO" }, { size: 64 });
    expect(volcano).toMatchObject({ width: 64, height: 64 });
    expect(volcano?.anchor[0]).toBe(32);
    expect(volcano?.anchor[1]).toBeGreaterThan(50);
    expect(icaoSymbol({ hazard: "TC" })?.anchor).toEqual([16, 16]);
  });

  it("writes heights in hundreds of feet", () => {
    expect(icaoSymbol({ hazard: "TROPOPAUSE", levelFtMsl: 38000 })?.svg).toContain(">380</text>");
    const low = icaoSymbol({ hazard: "TROPOPAUSE", levelFtMsl: 27000, extreme: "low" })?.svg ?? "";
    expect(low.indexOf(">270</text>")).toBeLessThan(low.indexOf(">L</text>"));
    const high =
      icaoSymbol({ hazard: "TROPOPAUSE", levelFtMsl: 46000, extreme: "high" })?.svg ?? "";
    expect(high.indexOf(">H</text>")).toBeLessThan(high.indexOf(">460</text>"));
    expect(icaoSymbol({ hazard: "FZLVL", levelFtMsl: 6000 })?.svg).toContain(">0°:060</text>");
  });

  it("draws the wind on a jet stream with pennants and feathers", () => {
    expect(jet({})).toContain(">FL320</text>");
    // Two pennants of 50, each drawn with an edge around it. Feathers are open lines.
    expect(jet({}).match(/Z/g)).toHaveLength(4);
    expect(jet({ windSpeedKt: 95 }).match(/Z/g)).toHaveLength(2);
    expect(jet({})).not.toContain("/400");
    expect(jet({ strongWindBaseFtMsl: 22000, strongWindTopFtMsl: 40000 })).toContain(
      ">220/400</text>",
    );
  });

  it("turns the wind with the jet stream, and keeps its text upright", () => {
    expect(jet({})).toContain("rotate(0 ");
    expect(jet({ windDirectionDeg: 225 })).toContain("rotate(-45 ");
    // From the east: the text would be upside down.
    const east = jet({ windDirectionDeg: 90 });
    expect(east).toContain("rotate(180 ");
    expect(/<g transform="rotate\((-?\d+) [^>]*><text/.exec(east)?.[1]).toBe("0");
  });

  it("has the pennants on the other side in the south, and cyclones that turn the other way", () => {
    expect(icaoSymbol({ hazard: "TC" }, { isSouthern: true })?.svg).not.toBe(
      icaoSymbol({ hazard: "TC" })?.svg,
    );
    const wind = {
      hazard: "JETSTREAM",
      windSpeedKt: 100,
      windDirectionDeg: 270,
      levelFtMsl: 30000,
    };
    expect(icaoSymbol(wind, { isSouthern: true })?.svg).not.toBe(icaoSymbol(wind)?.svg);
  });

  it("has the same key for the same image only", () => {
    const keys = [
      icaoSymbol({ hazard: "TC" }),
      icaoSymbol({ hazard: "TC", qualifier: "FRED" }),
      icaoSymbol({ hazard: "TC" }, { size: 64 }),
      icaoSymbol({ hazard: "TC" }, { isSouthern: true }),
      icaoSymbol({ hazard: "TC" }, { colors: { lines: "red" } }),
      icaoSymbol({ hazard: "TROPOPAUSE", levelFtMsl: 30000 }),
      icaoSymbol({ hazard: "TROPOPAUSE", levelFtMsl: 31000 }),
    ].map((symbol) => symbol?.key);
    expect(new Set(keys).size).toBe(keys.length);
    expect(icaoSymbol({ hazard: "TC" })?.key).toBe(keys[0]);
  });

  it("escapes what comes from a report", () => {
    expect(icaoSymbol({ hazard: "VOLCANO", qualifier: "<A&B>" })?.svg).toContain("&lt;A&amp;B&gt;");
  });
});

describe("icaoStyle", () => {
  it("has a scalloped edge for areas of significant weather", () => {
    const style = icaoStyle({ hazard: "CB", qualifier: "ISOL EMBD", topFtMsl: 45000 });
    expect(style).toEqual({
      color: "#1f2937",
      width: 1.5,
      dashes: [],
      edge: "scalloped",
      fillOpacity: 0,
      text: "ISOL EMBD CB\n450\nXXX",
      label: "Isolated embedded cumulonimbus, up to 45,000 ft",
    });
    expect(JSON.parse(JSON.stringify(style))).toEqual(style);
    expect(icaoStyle({ hazard: "ICE", qualifier: "SEV" }).edge).toBe("scalloped");
  });

  it("has a heavy broken line for turbulence, and a heavy line for a jet stream", () => {
    const turbulence = icaoStyle({
      hazard: "TURB",
      qualifier: "MOD",
      baseFtMsl: 26000,
      topFtMsl: 37000,
    });
    expect(turbulence).toMatchObject({ edge: "line", width: 3, text: "MOD TURB\n370\n260" });
    expect(turbulence.dashes).toHaveLength(2);
    expect(icaoStyle({ hazard: "JETSTREAM" })).toMatchObject({
      edge: "line",
      width: 4,
      dashes: [],
      text: "",
      label: "Jet stream",
    });
  });

  it.each([
    [
      { hazard: "VA", qualifier: "ETNA", baseFtMsl: 0, topFtMsl: 9000 },
      "VA\nETNA\n090\nSFC",
      "Volcanic ash, ETNA, surface to 9,000 ft",
      "line",
    ],
    [{ hazard: "TROPOPAUSE", levelFtMsl: 46000 }, "460", "Tropopause, 46,000 ft", "line"],
    [{ hazard: "FZLVL", levelFtMsl: 6000 }, "0°:060", "Freezing level, 6,000 ft", "line"],
    [
      { hazard: "HF COM AND GNSS", qualifier: "SEV" },
      "SEV HF COM AND GNSS",
      "Severe disturbance of HF radio and satellite navigation",
      "line",
    ],
    [
      { hazard: "RADIATION", qualifier: "MOD", baseFtMsl: 40000 },
      "MOD RADIATION\nXXX\n400",
      "Moderate radiation, above 40,000 ft",
      "line",
    ],
    [{ hazard: "BKN_CLD" }, "BKN_CLD", "Unknown hazard, BKN_CLD", "scalloped"],
    [{}, "?", "Unknown hazard", "scalloped"],
  ])("writes %o", (area, text, label, edge) => {
    expect(icaoStyle(area)).toMatchObject({ text, label, edge });
  });

  it("says when it is a forecast", () => {
    expect(icaoStyle({ hazard: "VA", isForecast: true }).label).toBe("Volcanic ash, forecast");
  });

  it("has another color", () => {
    expect(icaoStyle({ hazard: "CB" }, { color: "navy" }).color).toBe("navy");
  });
});

/** The numbers of the arcs: their radius, flags and ends. */
const arcs = (path: string) =>
  [...path.matchAll(/A([\d.]+) [\d.]+ 0 (\d) (\d) ([-\d.]+) ([-\d.]+)/g)].map((arc) =>
    arc.slice(1).map(Number),
  );

describe("scallopedPath", () => {
  const SQUARE = [
    [0, 0],
    [120, 0],
    [120, 120],
    [0, 120],
  ] as const;

  it("goes around in arcs of one size", () => {
    const path = scallopedPath(SQUARE, { size: 12 });
    expect(path).toMatch(/^M0 0A.*Z$/);
    expect(arcs(path)).toHaveLength(40);
    expect(arcs(path).at(-1)?.slice(3)).toEqual([0, 0]);
  });

  it("bulges to the outside, whichever way the positions go", () => {
    const [clockwise, counterclockwise] = [SQUARE, SQUARE.toReversed()].map((ring) =>
      arcs(scallopedPath(ring)),
    );
    expect(new Set(clockwise?.map(([, , sweep]) => sweep))).toEqual(new Set([1]));
    expect(new Set(counterclockwise?.map(([, , sweep]) => sweep))).toEqual(new Set([0]));
  });

  it("does not care whether the positions are closed", () => {
    expect(scallopedPath([...SQUARE, SQUARE[0]])).toBe(scallopedPath(SQUARE));
  });

  it("draws small areas too, and nothing without an area", () => {
    const small = [
      [0, 0],
      [2, 0],
      [2, 2],
    ] as const;
    expect(arcs(scallopedPath(small)).length).toBeGreaterThanOrEqual(3);
    expect(scallopedPath([])).toBe("");
    expect(
      scallopedPath([
        [1, 1],
        [1, 1],
      ]),
    ).toBe("");
  });
});
