import { describe, expect, it } from "vitest";

import { stationSymbol, type StationSymbolOptions, type StationWeather } from "../src/index.js";

const DENVER: StationWeather = {
  stationId: "KDEN",
  temperatureC: -3.3,
  dewpointC: -8,
  windDirectionDeg: 270,
  windSpeedKt: 12,
  windGustKt: 21,
  visibilitySm: 1.5,
  altimeterInHg: 29.92,
  weather: "-SN BR",
  clouds: [{ cover: "SCT" }, { cover: "OVC" }],
  ceilingFtAgl: 800,
  flightCategory: "IFR",
};

const textsOf = (weather: StationWeather, options?: StationSymbolOptions): readonly string[] =>
  [...stationSymbol(weather, options).svg.matchAll(/>([^<>]+)<\/text>/g)].map(
    ([, text = ""]) => text,
  );

const labelOf = (cover: string): string => stationSymbol({ clouds: [{ cover }] }).label;

describe("stationSymbol", () => {
  it("writes the values as the Aviation Weather Center does", () => {
    expect(textsOf(DENVER)).toEqual(["26", "18", "1½", "992", "008", "KDEN", "G21"]);
  });

  it("has the units of pilots, and metric ones", () => {
    const aviation = ["-3", "-8", "1½", "992", "008", "KDEN", "G21"];
    expect(textsOf(DENVER, { units: "aviation" })).toEqual(aviation);
    const metric = ["-3", "-8", "2.4", "013", "240", "KDEN", "G21"];
    expect(textsOf(DENVER, { units: "metric" })).toEqual(metric);
  });

  it("says all of it in its label", () => {
    expect(stationSymbol(DENVER, { units: "aviation" }).label).toBe(
      "KDEN, IFR, overcast, light snow, mist, wind from 270° at 12 kt, gusts of 21 kt",
    );
  });

  it("leaves out what is not known", () => {
    expect(textsOf({})).toEqual([]);
    expect(stationSymbol({}).label).toBe("Sky not known");
    expect(textsOf({ temperatureC: 0, dewpointC: -0.2 }, { units: "metric" })).toEqual(["0", "0"]);
  });

  it.each([
    [{ visibilitySm: 10, visibilityIsMore: true }, "10+"],
    [{ visibilitySm: 0 }, "0"],
    [{ visibilitySm: 0.25 }, "¼"],
    [{ visibilitySm: 2.75 }, "2¾"],
    [{ visibilitySm: 6.21 }, "6.2"],
    [{ visibilitySm: 0.06 }, "0.06"],
  ] as const)("writes the visibility %o", (weather, text) => {
    expect(textsOf(weather)).toEqual([text]);
  });

  it("draws the largest cover, in the color of the flight category", () => {
    expect(["CLR", "SKC", "CAVOK"].map(labelOf)).toEqual(["Clear", "Clear", "Clear"]);
    expect(["FEW", "SCT", "BKN", "OVX"].map(labelOf)).toEqual([
      "Few clouds",
      "Scattered clouds",
      "Broken clouds",
      "Sky hidden",
    ]);
    expect(stationSymbol({ verticalVisibilityFt: 200 }).label).toBe("Sky hidden");
    const colors = { IFR: "tomato" };
    expect(stationSymbol(DENVER, { colors }).svg).toContain("tomato");
    expect(stationSymbol({ ...DENVER, flightCategory: "VFR" }, { colors }).svg).not.toContain(
      "tomato",
    );
  });

  it("lies with its circle on the place, at any size", () => {
    expect(stationSymbol(DENVER)).toMatchObject({ width: 160, height: 160, anchor: [80, 80] });
    const half = stationSymbol(DENVER, { size: 80 });
    expect(half).toMatchObject({ width: 80, height: 80, anchor: [40, 40] });
  });

  it("draws the barbs beyond the texts", () => {
    const [, end = ""] = /M80 73V([\d.]+)M/.exec(stationSymbol(DENVER).svg) ?? [];
    expect(end).not.toBe("");
    // Four letters are about 32 pixels wide, and start 13 pixels from the middle.
    expect(80 - Number(end)).toBeGreaterThan(13 + 32);
  });

  it("draws the wind over the texts, and its edge under them, so that none hides the other", () => {
    const { svg } = stationSymbol(DENVER, { colors: { halo: "white", lines: "black" } });
    const station = svg.indexOf(">KDEN</text>");
    const [edge = -1, line = -1, ...others] = [...svg.matchAll(/rotate\(270/g)].map(
      ({ index }) => index,
    );
    expect(others).toEqual([]);
    expect(edge).toBeLessThan(station);
    expect(svg.slice(edge, station)).toContain('stroke="white"');
    expect(line).toBeGreaterThan(station);
    expect(svg.slice(line)).not.toMatch(/<path[^>]*stroke="white"/);
  });

  it("draws weather in the order of the report, from the left", () => {
    const { svg } = stationSymbol({ weather: "-SN BR" });
    const snow = svg.indexOf("translate(35 72)");
    const mist = svg.indexOf("translate(51 72)");
    expect(snow).toBeGreaterThan(0);
    expect(svg.indexOf("M2 6H14M2 10H14")).toBeGreaterThan(mist);
    expect(mist).toBeGreaterThan(snow);
  });

  it("has the same key only for the same image", () => {
    const { key } = stationSymbol(DENVER);
    expect(stationSymbol({ ...DENVER }).key).toBe(key);
    const others = [
      stationSymbol({ ...DENVER, temperatureC: 4 }),
      stationSymbol({ ...DENVER, flightCategory: "VFR" }),
      stationSymbol({ ...DENVER, windDirectionDeg: 280 }),
      stationSymbol(DENVER, { units: "metric" }),
      stationSymbol(DENVER, { size: 50 }),
      stationSymbol(DENVER, { isSouthern: true }),
      stationSymbol(DENVER, { colors: { text: "teal" } }),
    ].map((symbol) => symbol.key);
    expect(new Set([key, ...others]).size).toBe(8);
  });

  it("cannot be given elements", () => {
    const { svg } = stationSymbol({ stationId: "<b>&" }, { colors: { text: '"/>' } });
    expect(svg).toContain(">&lt;b&gt;&amp;</text>");
    expect(svg).toContain('fill="&quot;/&gt;"');
  });
});
