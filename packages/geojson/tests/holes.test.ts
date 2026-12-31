import { sigmetsToGeoJson, significantWeatherToGeoJson } from "@avwx-ts/geojson/iwxxm";
import { describe, expect, it } from "vitest";

import { collecting } from "./helpers.js";
import {
  area,
  instant,
  moment,
  NAMESPACES,
  parse,
  patch,
  report,
  ring,
  UNIT,
} from "./iwxxm-xml.js";

/** The geometry of a SIGMET whose area has `holes`, and what is reported. */
function withHoles(exterior: string, ...holes: readonly string[]) {
  const { options, reports } = collecting();
  const { features } = sigmetsToGeoJson(
    report(
      "SIGMET",
      `${UNIT("XXXX")}<sequenceNumber>1</sequenceNumber><validPeriod><gml:TimePeriod gml:id="vp"><gml:beginPosition>2026-01-01T00:00:00Z</gml:beginPosition><gml:endPosition>2026-01-01T04:00:00Z</gml:endPosition></gml:TimePeriod></validPeriod><phenomenon xlink:href="http://codes.wmo.int/49-2/SigWxPhenomena/VA"/><analysisCollection><analysisAndForecastPositionAnalysis gml:id="c"><analysis><SIGMETEvolvingConditionCollection gml:id="d" timeIndicator="OBSERVATION">${instant("00")}<member><SIGMETEvolvingCondition gml:id="e" intensityChange="NO_CHANGE">${area(ring(exterior), "", holes.map(ring))}</SIGMETEvolvingCondition></member></SIGMETEvolvingConditionCollection></analysis></analysisAndForecastPositionAnalysis></analysisCollection>`,
    ),
    options,
  );
  return { geometry: features[0]?.geometry, messages: reports.map(({ message }) => message) };
}

describe("holes in areas of IWXXM", () => {
  it("are kept, and go clockwise in an area that goes counterclockwise", () => {
    const clockwise = "2 2 4 2 4 4 2 4 2 2";
    const counterclockwise = "6 6 6 8 8 8 8 6 6 6";
    expect(withHoles("0 0 0 10 10 10 10 0 0 0", clockwise, counterclockwise)).toEqual({
      geometry: {
        type: "Polygon",
        coordinates: [
          [
            [0, 0],
            [10, 0],
            [10, 10],
            [0, 10],
            [0, 0],
          ],
          [
            [2, 2],
            [2, 4],
            [4, 4],
            [4, 2],
            [2, 2],
          ],
          [
            [6, 6],
            [6, 8],
            [8, 8],
            [8, 6],
            [6, 6],
          ],
        ],
      },
      messages: [],
    });
  });

  it("are in the part of an area across the antimeridian that they are in", () => {
    const { geometry } = withHoles(
      "0 170 0 -170 10 -170 10 170 0 170",
      "4 -176 4 -174 6 -174 4 -176",
    );
    expect(geometry?.type === "MultiPolygon" && geometry.coordinates).toEqual([
      [
        [
          [170, 0],
          [180, 0],
          [180, 10],
          [170, 10],
          [170, 0],
        ],
      ],
      [
        [
          [-180, 0],
          [-170, 0],
          [-170, 10],
          [-180, 10],
          [-180, 0],
        ],
        [
          [-176, 4],
          [-174, 6],
          [-174, 4],
          [-176, 4],
        ],
      ],
    ]);
  });

  it("are cut at the antimeridian", () => {
    const { geometry } = withHoles(
      "0 170 0 -170 10 -170 10 170 0 170",
      "4 178 4 -178 6 -178 6 178 4 178",
    );
    const holes =
      geometry?.type === "MultiPolygon" ? geometry.coordinates.map(([, hole]) => hole) : [];
    expect(holes).toHaveLength(2);
    expect(holes[0]).toEqual(
      expect.arrayContaining([
        [178, 4],
        [180, 4],
        [180, 6],
        [178, 6],
      ]),
    );
    expect(holes[1]).toEqual(
      expect.arrayContaining([
        [-180, 4],
        [-178, 4],
        [-178, 6],
        [-180, 6],
      ]),
    );
  });

  it.each([
    ["0 0 0 10 10 10 10 0 0 0", "4 -0.001 4 2 6 2 4 -0.001"],
    ["0 170 0 -170 10 -170 10 170 0 170", "4 169.999 4 172 6 172 4 169.999"],
    ["0 -100 0 100 10 100 10 -100 0 -100", "4 97 4 99 6 99 4 97"],
  ])("are kept near to an edge, or a little beyond it: %s", (exterior, hole) => {
    const { geometry } = withHoles(exterior, hole);
    const polygons =
      geometry?.type === "MultiPolygon" ? geometry.coordinates : [geometry?.coordinates ?? []];
    expect(polygons.filter(({ length }) => length === 2)).toHaveLength(1);
  });

  it("are left out without an area, and reported when they are not on the earth", () => {
    const square = "0 0 0 10 10 10 10 0 0 0";
    const { geometry } = withHoles(square);
    expect(geometry?.type).toBe("Polygon");
    expect(withHoles(square, "2 2 2 4 2 2")).toEqual({ geometry, messages: [] });
    expect(withHoles(square, "2 2 2 4 9999 9999 2 2")).toEqual({
      geometry,
      messages: ["has a hole with a position that is not on the earth, which is filled"],
    });
  });

  it("are kept in each area of a significant weather forecast", () => {
    const { options, reports } = collecting();
    const patches = `${patch(ring("0 0 0 10 10 10 10 0 0 0"), ring("2 2 2 4 4 4 2 2"))}${patch(ring("20 20 20 30 30 30 20 20"))}`;
    const { features } = significantWeatherToGeoJson(
      parse(
        `<WAFSSignificantWeatherForecast ${NAMESPACES} gml:id="r" reportStatus="NORMAL" permissibleUsage="OPERATIONAL">${moment("issueTime", "2026-01-01T03:00:00Z")}<originatingCentre/><phenomenonCategory>weatherForecasts</phenomenonCategory><feature><MeteorologicalFeature gml:id="f"><phenomenon xlink:href="http://codes.wmo.int/iwxxm/MeteorologicalFeature/TURBULENCE"/><phenomenonGeometry><ElevatedVolume gml:id="v"><gml:patches>${patches}</gml:patches></ElevatedVolume></phenomenonGeometry></MeteorologicalFeature></feature></WAFSSignificantWeatherForecast>`,
      ),
      options,
    );
    const geometry = features[0]?.geometry;
    expect(reports).toEqual([]);
    expect(
      geometry?.type === "MultiPolygon" && geometry.coordinates.map(({ length }) => length),
    ).toEqual([2, 1]);
  });
});
