import { describe, expect, expectTypeOf, it } from "vitest";

import {
  type Box,
  getCacheUrl,
  getGairmetUrl,
  getMetarUrl,
  getPirepUrl,
  getSigmetUrl,
  getStationUrl,
  getTafUrl,
} from "../src/index.js";

const API = "https://aviationweather.gov/api/data";
const NEW_YORK: Box = { west: -80, south: 38, east: -72, north: 43 };

describe("the URLs of reports", () => {
  it("ask for stations by name", () => {
    expect(getMetarUrl({ ids: ["KJFK", "EGLL"] })).toBe(`${API}/metar?ids=KJFK,EGLL&format=xml`);
    expect(getTafUrl({ ids: ["KJFK"], time: "issue" })).toBe(
      `${API}/taf?ids=KJFK&time=issue&format=xml`,
    );
    expect(getStationUrl({ ids: ["@WA"] })).toBe(`${API}/stationinfo?ids=@WA&format=xml`);
  });

  it("ask for a box, whose south comes first", () => {
    expect(getMetarUrl({ box: NEW_YORK, hours: 2 })).toBe(
      `${API}/metar?bbox=38,-80,43,-72&hours=2&format=xml`,
    );
  });

  it("round a box outwards to the three decimals that AWC takes", () => {
    const box = { west: -80.00012, south: 38.00012, east: -72.00012, north: 43.00012 };
    expect(getStationUrl({ box })).toBe(`${API}/stationinfo?bbox=38,-80.001,43.001,-72&format=xml`);
  });

  it("ask for PIREPs in a box, or around an airport", () => {
    expect(getPirepUrl({ box: NEW_YORK, age: 3 })).toBe(
      `${API}/pirep?bbox=38,-80,43,-72&age=3&format=xml`,
    );
    expect(getPirepUrl({ id: "KJFK", distance: 100, intensity: "mod" })).toBe(
      `${API}/pirep?id=KJFK&distance=100&inten=mod&format=xml`,
    );
  });

  it("ask for SIGMETs and G-AIRMETs, all without options", () => {
    expect(getSigmetUrl()).toBe(`${API}/sigmet?format=xml`);
    expect(getSigmetUrl({ hazard: "ice" })).toBe(`${API}/sigmet?hazard=ice&format=xml`);
    expect(getGairmetUrl()).toBe(`${API}/gairmet?format=xml`);
    expect(getGairmetUrl({ product: "zulu", hazard: "fzlvl", forecastHour: 0 })).toBe(
      `${API}/gairmet?product=zulu&hazard=fzlvl&fore=0&format=xml`,
    );
  });

  it("have a time without milliseconds", () => {
    const date = new Date("2026-12-25T12:00:00.123Z");
    expect(getMetarUrl({ ids: ["KJFK"], date })).toBe(
      `${API}/metar?ids=KJFK&date=2026-12-25T12:00:00Z&format=xml`,
    );
  });

  it("escape what is not a name", () => {
    expect(getMetarUrl({ ids: ["K&x=1"] })).toBe(`${API}/metar?ids=K%26x%3D1&format=xml`);
  });
});

describe("the URLs of cache files", () => {
  it("have the names of AWC", () => {
    const files = (["metar", "taf", "pirep", "sigmet", "gairmet", "station"] as const).map(
      (product) => getCacheUrl(product).replace("https://aviationweather.gov/data/cache/", ""),
    );
    expect(files).toEqual([
      "metars.cache.xml.gz",
      "tafs.cache.xml.gz",
      "aircraftreports.cache.xml.gz",
      "sigmets.cache.xml.gz",
      "gairmets.cache.xml.gz",
      "stations.cache.xml.gz",
    ]);
  });
});

describe("the server", () => {
  it("can be another, such as a proxy", () => {
    expect(getSigmetUrl({ base: "https://example.com/awc/" })).toBe(
      "https://example.com/awc/api/data/sigmet?format=xml",
    );
    expect(getSigmetUrl({ base: { href: "https://example.com/awc" } })).toBe(
      "https://example.com/awc/api/data/sigmet?format=xml",
    );
    expect(getCacheUrl("metar", { base: "/awc" })).toBe("/awc/data/cache/metars.cache.xml.gz");
  });
});

describe("the types", () => {
  it("want either names or a box", () => {
    type MetarOptions = Parameters<typeof getMetarUrl>[0];
    expectTypeOf<{ ids: string[] }>().toExtend<MetarOptions>();
    expectTypeOf<{ box: Box }>().toExtend<MetarOptions>();
    expectTypeOf<{ hours: number }>().not.toExtend<MetarOptions>();
    expectTypeOf<{ ids: string[]; box: Box }>().not.toExtend<MetarOptions>();
  });
});
