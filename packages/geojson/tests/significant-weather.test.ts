import { significantWeatherToGeoJson } from "@avwx-ts/geojson/iwxxm";
import { describe, expect, it } from "vitest";

import { collecting } from "./helpers.js";
import { moment, NAMESPACES, parse } from "./iwxxm-xml.js";

const VECTORS = "<gml:vectorAtStart>1 2</gml:vectorAtStart><gml:vectorAtEnd>3 4</gml:vectorAtEnd>";

const curve = (positions: string, segment = "CubicSpline") =>
  `<gml:Curve gml:id="c"><gml:segments><gml:${segment}><gml:posList>${positions}</gml:posList>${segment === "CubicSpline" ? VECTORS : ""}</gml:${segment}></gml:segments></gml:Curve>`;

const LOOP = "0 0 0 10 10 10 10 0 0 0";

const patch = (positions: string, segment?: string) =>
  `<gml:patches><gml:PolygonPatch><gml:exterior><gml:Ring><gml:curveMember>${curve(positions, segment)}</gml:curveMember></gml:Ring></gml:exterior></gml:PolygonPatch></gml:patches>`;

const elevation = (name: string, value: string | undefined, uom = "FL") =>
  value === undefined
    ? `<${name} uom="N/A" xsi:nil="true" nilReason="http://codes.wmo.int/iwxxm/nil/inapplicable"/>`
    : `<${name} uom="${uom}">${value}</${name}>`;

const elevatedVolume = (top?: string, base?: string, uom?: string, segment?: string) =>
  `<ElevatedVolume gml:id="v">${patch(LOOP, segment)}${elevation("upperElevation", top, uom)}${elevation("lowerElevation", base, uom)}</ElevatedVolume>`;

const point = (position: string) =>
  `<gml:Point gml:id="p"><gml:pos>${position}</gml:pos></gml:Point>`;

const code = (name: string, table: string, value: number) =>
  `<${name} xlink:href="http://codes.wmo.int/bufr4/codeflag/${table}/${value}"/>`;

/** The features of a forecast with one phenomenon, and what is reported. */
function converted(phenomenon: string, geometry: string, ...properties: readonly string[]) {
  const { options, reports } = collecting();
  const { features } = significantWeatherToGeoJson(
    parse(
      `<WAFSSignificantWeatherForecast ${NAMESPACES} gml:id="r" reportStatus="NORMAL" permissibleUsage="OPERATIONAL">${moment("issueTime", "2026-01-01T03:00:00Z")}<originatingCentre><WorldAreaForecastCentre>London</WorldAreaForecastCentre></originatingCentre><phenomenonCategory>weatherForecasts</phenomenonCategory>${moment("phenomenonBaseTime", "2026-01-01T00:00:00Z")}${moment("phenomenonTime", "2026-01-02T00:00:00Z")}<feature><MeteorologicalFeature gml:id="f"><gml:identifier codeSpace="x">eb32</gml:identifier><phenomenon xlink:href="http://codes.wmo.int/iwxxm/MeteorologicalFeature/${phenomenon}"/><phenomenonGeometry>${geometry}</phenomenonGeometry>${properties.map((property) => `<phenomenonProperty>${property}</phenomenonProperty>`).join("")}</MeteorologicalFeature></feature></WAFSSignificantWeatherForecast>`,
    ),
    options,
  );
  return { features, messages: reports.map(({ message }) => message) };
}

const jet = (line: string, ...winds: readonly string[]) =>
  converted("JETSTREAM", curve(line), ...winds);
const windSymbol = (position: string, speed: string, more = "") =>
  `<WAFSJetStreamWindSymbol gml:id="w"><location><ElevatedPoint gml:id="e"><gml:pos>${position}</gml:pos><elevation uom="M">10668</elevation></ElevatedPoint></location><windSpeed uom="m/s">${speed}</windSpeed>${more}</WAFSJetStreamWindSymbol>`;

const OF_FORECAST = {
  product: "significant-weather",
  centerName: "London",
  featureId: "eb32",
  issuedAt: "2026-01-01T03:00:00Z",
  baseTime: "2026-01-01T00:00:00Z",
  validAt: "2026-01-02T00:00:00Z",
};

describe("significantWeatherToGeoJson", () => {
  it("has turbulence, how strong it is, and between which heights", () => {
    const { features, messages } = converted(
      "TURBULENCE",
      elevatedVolume("12192.0", "10363.2", "M"),
      code("DegreeOfTurbulence", "0-11-030", 10),
    );
    expect(messages).toEqual([]);
    expect(features).toHaveLength(1);
    expect(features[0]?.geometry.type).toBe("Polygon");
    expect(features[0]?.properties).toEqual({
      ...OF_FORECAST,
      hazard: "TURB",
      qualifier: "MOD",
      baseFtMsl: 34000,
      topFtMsl: 40000,
    });
  });

  it.each([
    ["TURBULENCE", "DegreeOfTurbulence", "0-11-030", 6, "TURB", "MOD"],
    ["TURBULENCE", "DegreeOfTurbulence", "0-11-030", 11, "TURB", "SEV"],
    ["TURBULENCE", "DegreeOfTurbulence", "0-11-030", 19, "TURB", "MOD OCNL SEV"],
    ["TURBULENCE", "DegreeOfTurbulence", "0-11-030", 63, "TURB", undefined],
    ["AIRFRAME_ICING", "DegreeOfIcing", "0-20-041", 5, "ICE", "MOD"],
    ["AIRFRAME_ICING", "DegreeOfIcing", "0-20-041", 7, "ICE", "SEV"],
    ["CLOUD", "CloudDistribution", "0-20-008", 9, "CLOUD", "ISOL EMBD"],
    ["CLOUD", "CloudDistribution", "0-20-008", 12, "CLOUD", "FRQ"],
    ["CLOUD", "CloudType", "0-20-012", 9, "CB", undefined],
  ])("reads %s with %s %s/%i", (phenomenon, name, table, value, hazard, qualifier) => {
    const [feature] = converted(
      phenomenon,
      elevatedVolume("400"),
      code(name, table, value),
    ).features;
    expect(feature?.properties.hazard).toBe(hazard);
    expect(feature?.properties.qualifier).toBe(qualifier);
  });

  it("leaves out a height that is not known", () => {
    const [feature] = converted(
      "CLOUD",
      elevatedVolume("450"),
      code("CloudDistribution", "0-20-008", 11),
      code("CloudType", "0-20-012", 9),
    ).features;
    expect(feature?.properties).toEqual({
      ...OF_FORECAST,
      hazard: "CB",
      qualifier: "OCNL EMBD",
      topFtMsl: 45000,
    });
  });

  it("rounds a spline through all of its positions", () => {
    const [feature] = converted("TURBULENCE", elevatedVolume("400", "300")).features;
    const ring =
      feature?.geometry.type === "Polygon" ? (feature.geometry.coordinates[0] ?? []) : [];
    expect(ring).toEqual(
      expect.arrayContaining([
        [0, 0],
        [10, 0],
        [10, 10],
        [0, 10],
      ]),
    );
    expect(ring.length).toBeGreaterThan(20);
    expect(ring[0]).toEqual(ring.at(-1));
    // It is round at the first position too, where it closes, and stays near to the straight lines.
    expect(ring.every(([x = 0, y = 0]) => x > -2 && x < 12 && y > -2 && y < 12)).toBe(true);
    expect(ring.some(([x = 0, y = 0]) => x > 0 && x < 1 && y < 0)).toBe(true);
    expect(ring.some(([x = 0, y = 0]) => x < 0 && y > 0 && y < 1)).toBe(true);
  });

  it("keeps straight lines straight", () => {
    const [feature] = converted(
      "TURBULENCE",
      elevatedVolume("400", "300", "FL", "LineStringSegment"),
    ).features;
    expect(feature?.geometry).toHaveProperty(["coordinates", 0, "length"], 5);
  });

  it("has the axis of a jet stream, and the wind at places of it", () => {
    const { features, messages } = jet(
      "0 0 0 10 0 20 10 20",
      windSymbol("0 10", "51.5"),
      windSymbol(
        "0 20",
        "61.8",
        `${elevation("IsotachUpperElevation", "400")}${elevation("IsotachLowerElevation", "220")}`,
      ),
    );
    expect(messages).toEqual([]);
    expect(features.map(({ geometry }) => geometry.type)).toEqual(["LineString", "Point", "Point"]);
    expect(features.map(({ properties }) => properties.hazard)).toEqual([
      "JETSTREAM",
      "JETSTREAM",
      "JETSTREAM",
    ]);
    expect(features[0]?.properties).toEqual({ ...OF_FORECAST, hazard: "JETSTREAM" });
    expect(features[1]?.properties).toMatchObject({ windSpeedKt: 100, levelFtMsl: 35000 });
    // The wind goes along the line, to the east here, so that it comes from the west.
    expect(features[1]?.properties.windDirectionDeg).toBe(270);
    expect(features[2]?.properties).toMatchObject({
      windSpeedKt: 120,
      strongWindBaseFtMsl: 22000,
      strongWindTopFtMsl: 40000,
    });
    expect(features[2]?.properties.windDirectionDeg).toBeGreaterThan(200);
    expect(features[2]?.properties.windDirectionDeg).toBeLessThan(250);
  });

  it("knows the direction of a jet stream where degrees of longitude are short", () => {
    // At 60 degrees a degree of longitude is half as long, so it goes to the northeast.
    const wind = jet("60 0 60.1 0.2", windSymbol("60 0", "50")).features[1]?.properties;
    expect(wind?.windDirectionDeg).toBe(225);
  });

  it("has a jet stream across the antimeridian", () => {
    const { features } = jet("40 170 40 -170", windSymbol("40 -170", "50"));
    expect(features[0]?.geometry.type).toBe("MultiLineString");
    expect(features[1]?.properties.windDirectionDeg).toBe(270);
  });

  it("has the tropopause as a point or as a line of one height", () => {
    const level = `<ElevatedLevel gml:id="l">${elevation("elevation", "460")}</ElevatedLevel>`;
    expect(
      converted(
        "TROPOPAUSE",
        `<ElevatedPoint gml:id="p"><gml:pos>10 20</gml:pos>${elevation("elevation", "340")}</ElevatedPoint>`,
      ).features,
    ).toMatchObject([
      {
        geometry: { type: "Point", coordinates: [20, 10] },
        properties: { hazard: "TROPOPAUSE", levelFtMsl: 34000 },
      },
    ]);
    const polygon = `<gml:Polygon gml:id="g"><gml:exterior><gml:LinearRing><gml:posList>${LOOP}</gml:posList></gml:LinearRing></gml:exterior></gml:Polygon>`;
    expect(converted("TROPOPAUSE", polygon, level).features).toMatchObject([
      { geometry: { type: "Polygon" }, properties: { levelFtMsl: 46000 } },
    ]);
  });

  it("has places with names", () => {
    expect(
      converted("VOLCANO", point("37.7 15"), '<Volcano gml:id="n"><name>ETNA</name></Volcano>')
        .features,
    ).toEqual([
      {
        type: "Feature",
        geometry: { type: "Point", coordinates: [15, 37.7] },
        properties: { ...OF_FORECAST, hazard: "VOLCANO", qualifier: "ETNA" },
      },
    ]);
    expect(
      converted(
        "TROPICAL_CYCLONE",
        point("25 -78"),
        '<TropicalCyclone gml:id="n"><name>FRED</name></TropicalCyclone>',
      ).features[0]?.properties,
    ).toMatchObject({ hazard: "TC", qualifier: "FRED" });
    expect(
      converted(
        "RADIATION",
        point("53 -24"),
        '<RadiationIncident gml:id="n"><siteName nilReason="http://codes.wmo.int/iwxxm/nil/missing"/><incidentTime/></RadiationIncident>',
      ).features[0]?.properties,
    ).toEqual({ ...OF_FORECAST, hazard: "RDOACT CLD" });
    expect(converted("SANDSTORM", point("25 8")).features[0]?.properties.hazard).toBe("SS");
  });

  it("keeps the code of a phenomenon that charts do not have", () => {
    expect(converted("CONVERGENCE_LINE", curve("0 0 0 10")).features[0]?.properties.hazard).toBe(
      "CONVERGENCE_LINE",
    );
  });

  it("reports what has no geometry that it knows", () => {
    expect(converted("VOLCANO", "")).toEqual({ features: [], messages: ["has no position"] });
    expect(converted("VOLCANO", '<gml:MultiPoint gml:id="m"/>')).toEqual({
      features: [],
      messages: ["has a geometry of an unknown kind, MultiPoint", "has no position"],
    });
  });
});
