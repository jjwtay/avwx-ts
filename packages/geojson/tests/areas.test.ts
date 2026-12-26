import { gairmetsToGeoJson, sigmetsToGeoJson } from "@avwx-ts/geojson/awc";
import type { GAIRMET } from "@avwx-ts/awc/gairmet";
import type { SIGMET } from "@avwx-ts/awc/sigmet";
import { describe, expect, it } from "vitest";

import { collecting, points, RESPONSE } from "./helpers.js";

const sigmets = (...SIGMET: readonly SIGMET[]) =>
  ({ ...RESPONSE, data: { kind: "data", SIGMET } }) as const;
const gairmets = (...GAIRMET: readonly GAIRMET[]) =>
  ({ ...RESPONSE, data: { kind: "data", GAIRMET } }) as const;
const area = (...pairs: readonly (readonly [number, number])[]) =>
  ({ kind: "area", point: points(...pairs) }) as const;
/** The geometry of a SIGMET with one area. */
const geometryOf = (...pairs: readonly (readonly [number, number])[]) =>
  sigmetsToGeoJson(sigmets({ kind: "SIGMET", area: area(...pairs) })).features[0]?.geometry;

describe("sigmetsToGeoJson", () => {
  it("gives an area with its hazard", () => {
    const { features } = sigmetsToGeoJson(
      sigmets({
        kind: "SIGMET",
        raw_text: "WAAF SIGMET 23",
        fir: "WAAF",
        fir_name: "WAAF UJUNG PANDANG",
        series_id: "23",
        valid_time_from: "T1",
        valid_time_to: "T2",
        altitude: { kind: "altitude", base_ft_msl: 0, top_ft_msl: 7000 },
        movement_dir: "SW",
        movement_spd_kt: 5,
        change: "NC",
        hazard: { kind: "hazard", type: "VA", qualifier: "MT IBU" },
        area: area([0, 0], [1, 0], [1, 1], [0, 0]),
      }),
    );
    expect(features).toEqual([
      {
        type: "Feature",
        geometry: {
          type: "Polygon",
          coordinates: [
            [
              [0, 0],
              [1, 0],
              [1, 1],
              [0, 0],
            ],
          ],
        },
        properties: {
          product: "sigmet",
          firId: "WAAF",
          firName: "WAAF UJUNG PANDANG",
          seriesId: "23",
          validFrom: "T1",
          validTo: "T2",
          hazard: "VA",
          qualifier: "MT IBU",
          baseFtMsl: 0,
          topFtMsl: 7000,
          movementDirection: "SW",
          movementSpeedKt: 5,
          change: "NC",
          rawText: "WAAF SIGMET 23",
        },
      },
    ]);
  });

  it("closes a ring, turns it counterclockwise and leaves out a point that repeats", () => {
    expect(geometryOf([0, 0], [0, 1], [0, 1], [1, 1])).toEqual({
      type: "Polygon",
      coordinates: [
        [
          [0, 0],
          [1, 1],
          [0, 1],
          [0, 0],
        ],
      ],
    });
  });

  it.each([
    ["with a longitude above 180", 190],
    ["with a jump to the other side", -170],
  ])("splits an area at the antimeridian, %s", (_name, east) => {
    const geometry = geometryOf([170, 0], [east, 0], [east, 10], [170, 10], [170, 0]);
    expect(geometry?.type).toBe("MultiPolygon");
    expect(new Set((geometry as { coordinates: unknown[] }).coordinates.map(sizeOf))).toEqual(
      new Set(["170 0 180 10", "-180 0 -170 10"]),
    );
  });

  it("moves an area that is all beyond the antimeridian", () => {
    expect(geometryOf([180, 0], [182, 0], [182, 1], [180, 0])).toEqual({
      type: "Polygon",
      coordinates: [
        [
          [-180, 0],
          [-178, 0],
          [-178, 1],
          [-180, 0],
        ],
      ],
    });
  });

  it("gives one geometry for several areas, and a line for a line", () => {
    const square = area([0, 0], [1, 0], [1, 1], [0, 0]);
    const other = area([5, 0], [6, 0], [6, 1], [5, 0]);
    const { features } = sigmetsToGeoJson(
      sigmets(
        { kind: "SIGMET", multiarea: { kind: "multiarea", area: [square, other] } },
        { kind: "SIGMET", line: { kind: "line", point: points([0, 0], [1, 1]) } },
        { kind: "SIGMET", line: { kind: "line", point: points([179, 0], [-179, 2]) } },
      ),
    );
    expect(features.map(({ geometry }) => geometry.type)).toEqual([
      "MultiPolygon",
      "LineString",
      "MultiLineString",
    ]);
    expect(features[2]?.geometry).toEqual({
      type: "MultiLineString",
      coordinates: [
        [
          [179, 0],
          [180, 1],
        ],
        [
          [-180, 1],
          [-179, 2],
        ],
      ],
    });
  });

  it("leaves out one without an area, or with too few points, and reports it", () => {
    const { options, reports } = collecting();
    const response = sigmets({ kind: "SIGMET" }, { kind: "SIGMET", area: area([0, 0], [1, 1]) });
    expect(sigmetsToGeoJson(response, options).features).toEqual([]);
    expect(reports.map(({ path }) => path)).toEqual(["data.SIGMET[0]", "data.SIGMET[1]"]);
  });
});

/** The west, south, east and north of a polygon. */
function sizeOf(polygon: unknown): string {
  const [ring = []] = polygon as [number, number][][];
  const x = ring.map(([longitude]) => longitude);
  const y = ring.map(([, latitude]) => latitude);
  return [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)].join(" ");
}

describe("gairmetsToGeoJson", () => {
  const ICE: GAIRMET = {
    kind: "GAIRMET",
    receipt_time: "T0",
    issue_time: "T1",
    expire_time: "T3",
    product: "ZULU",
    tag: "1C",
    roughly_the_number_of_hours_between_the_issue_time_and_the_valid_time: 3,
    valid_time: "T2",
    hazard: { kind: "hazard", type: "ICE", severity: "MOD" },
    geometry_type: "AREA",
    altitude: [
      { kind: "altitude", min_ft_msl: "FZL", max_ft_msl: "17000" },
      { kind: "altitude", level_ft_msl: "" },
    ],
    fzl_altitude: { kind: "fzl_altitude", min_ft_msl: "SFC00", max_ft_msl: "06000" },
    area: [area([0, 0], [1, 0], [1, 1], [0, 0])],
  };

  it("gives an area with altitudes that can be the surface or the freezing level", () => {
    const [feature] = gairmetsToGeoJson(gairmets(ICE)).features;
    expect(feature?.geometry.type).toBe("Polygon");
    expect(feature?.properties).toEqual({
      product: "gairmet",
      series: "ZULU",
      tag: "1C",
      issuedAt: "T1",
      validAt: "T2",
      expiresAt: "T3",
      forecastHour: 3,
      hazard: "ICE",
      severity: "MOD",
      baseFtMsl: "FZL",
      topFtMsl: 17000,
      freezingLevelBaseFtMsl: "SFC",
      freezingLevelTopFtMsl: 6000,
    });
  });

  it("gives a freezing level as an open line, without the leftovers of AWC", () => {
    const [feature] = gairmetsToGeoJson(
      gairmets({
        ...ICE,
        hazard: { kind: "hazard", type: "FZLVL", severity: "" },
        geometry_type: "LINE",
        altitude: [
          { kind: "altitude", min_ft_msl: "null00", max_ft_msl: "-1" },
          { kind: "altitude", level_ft_msl: "04000" },
        ],
        fzl_altitude: { kind: "fzl_altitude", min_ft_msl: "-1", max_ft_msl: "-1" },
        area: [area([0, 0], [1, 0], [1, 1])],
        due_to: "X",
      }),
    ).features;
    expect(feature?.geometry).toEqual({
      type: "LineString",
      coordinates: [
        [0, 0],
        [1, 0],
        [1, 1],
      ],
    });
    expect(feature?.properties).toMatchObject({ hazard: "FZLVL", levelFtMsl: 4000, dueTo: "X" });
    expect(Object.keys(feature?.properties ?? {})).not.toEqual(
      expect.arrayContaining(["severity"]),
    );
    expect(feature?.properties).not.toHaveProperty("baseFtMsl");
    expect(feature?.properties).not.toHaveProperty("freezingLevelTopFtMsl");
  });

  it("reports an altitude that it does not know", () => {
    const { options, reports } = collecting();
    const altitude = [{ kind: "altitude", min_ft_msl: "LOW" }] as const;
    const [feature] = gairmetsToGeoJson(gairmets({ ...ICE, altitude }), options).features;
    expect(feature?.properties).not.toHaveProperty("baseFtMsl");
    expect(reports).toEqual([
      { path: "data.GAIRMET[0].altitude", message: 'has an unknown altitude, "LOW"' },
    ]);
  });
});
