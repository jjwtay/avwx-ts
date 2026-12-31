import type { TafProperties } from "@avwx-ts/geojson";
import type { FeatureCollection, Point } from "geojson";
import { describe, expect, it } from "vitest";

import { differences } from "../check-live/differences.ts";

const rawText =
  "TAF LFPG 301700Z 3018/3124 20010G20KT 9999 BKN050 TEMPO 3018/3020 4000 -RA BKN012 TEMPO 3018/3020 2500 RA BKN008";
const BASE = { validFrom: "18", validTo: "24", visibilitySm: 6 } as const;
const TEMPO = { change: "TEMPO", validFrom: "18", validTo: "20" } as const;
const LIGHT = { ...TEMPO, visibilitySm: 2.49, weather: "-RA" } as const;
const HEAVY = { ...TEMPO, visibilitySm: 1.55, weather: "RA" } as const;

const tafs = (
  periods: readonly Partial<TafProperties>[],
  coordinates = [2.55, 49.01],
): FeatureCollection<Point, TafProperties> => ({
  type: "FeatureCollection",
  features: periods.map((period) => ({
    type: "Feature",
    geometry: { type: "Point", coordinates },
    properties: { product: "taf", rawText, ...period },
  })),
});

const compare = (
  own: FeatureCollection<Point, TafProperties>,
  other: FeatureCollection<Point, TafProperties>,
) =>
  differences(
    own,
    other,
    ({ validFrom, validTo, change = "" }) => `${validFrom} ${validTo} ${change}`,
    ["visibilitySm", "weather"],
  );

describe("differences", () => {
  it("finds none in the same reports, also without what IWXXM does not know", () => {
    const { visibilitySm: _visibility, ...unknown } = BASE;
    expect(compare(tafs([BASE]), tafs([BASE]))).toEqual([]);
    expect(compare(tafs([BASE]), tafs([unknown]))).toEqual([]);
  });

  it("finds another value and another position", () => {
    expect(compare(tafs([BASE]), tafs([{ ...BASE, visibilitySm: 600 }]))).toEqual([
      `another visibilitySm for ${rawText}`,
    ]);
    expect(compare(tafs([BASE]), tafs([BASE], [49.01, 2.55]))).toEqual([
      `another position for ${rawText}`,
    ]);
  });

  it("compares two changes of a kind at the same time each with its own, in any order", () => {
    const own = tafs([BASE, LIGHT, HEAVY]);
    expect(compare(own, tafs([BASE, LIGHT, HEAVY]))).toEqual([]);
    expect(compare(own, tafs([BASE, HEAVY, LIGHT]))).toEqual([]);
  });

  it("compares one with few values last, since it is like many", () => {
    const { visibilitySm: _visibility, weather: _weather, ...unknown } = HEAVY;
    expect(compare(tafs([BASE, LIGHT, HEAVY]), tafs([BASE, unknown, LIGHT]))).toEqual([]);
  });

  it("finds a wrong value in one of two changes at the same time", () => {
    const wrong = { ...HEAVY, visibilitySm: 155 };
    expect(compare(tafs([BASE, LIGHT, HEAVY]), tafs([BASE, LIGHT, wrong]))).toEqual([
      `another visibilitySm for ${rawText}`,
    ]);
  });

  it("finds a change that has the values of the other one", () => {
    expect(compare(tafs([BASE, LIGHT, HEAVY]), tafs([BASE, LIGHT, LIGHT]))).toEqual([
      `another visibilitySm for ${rawText}`,
      `another weather for ${rawText}`,
    ]);
  });

  it("finds that too few reports are in both", () => {
    expect(compare(tafs([BASE, LIGHT, HEAVY]), tafs([BASE]))).toEqual([
      "only 1 of 3 are in both formats",
    ]);
  });
});
