import {
  spaceWeatherAdvisoriesToGeoJson,
  tropicalCycloneAdvisoriesToGeoJson,
  volcanicAshAdvisoriesToGeoJson,
} from "@avwx-ts/geojson/iwxxm";
import type { MultiPolygon, Point, Polygon, Position } from "geojson";
import { describe, expect, it } from "vitest";

import { collecting } from "./helpers.js";
import { center, circle, instant, moment, NIL, point, report, ring, volume } from "./iwxxm-xml.js";

const limits = (base: string, top: string) =>
  `<aixm:upperLimit uom="FL">${top}</aixm:upperLimit>${base}`;
const FROM_GROUND = "<aixm:lowerLimit>GND</aixm:lowerLimit>";

const cloud = (kind: string, content: string) =>
  `<ashCloud><VolcanicAshCloud${kind} gml:id="k"><ashCloudExtent>${content}</ashCloudExtent>${
    kind === "ObservedOrEstimated"
      ? '<directionOfMotion uom="deg">135</directionOfMotion><speedOfMotion uom="[kn_i]">20</speedOfMotion>'
      : ""
  }</VolcanicAshCloud${kind}></ashCloud>`;

const ashAdvisory = (observation: string, forecasts: string) =>
  report(
    "VolcanicAshAdvisory",
    `${center("issuingVolcanicAshAdvisoryCentre", "TOKYO", "RJTD")}<volcano><metce:EruptingVolcano gml:id="z"><metce:name>KARYMSKY 1000-13</metce:name>${point("metce:position", "54 159")}<metce:eruptionDate>2026-01-01T00:00:00Z</metce:eruptionDate></metce:EruptingVolcano></volcano><stateOrRegion>RUSSIA</stateOrRegion><sourceElevationAMSL uom="m">1536</sourceElevationAMSL><advisoryNumber>2026/4</advisoryNumber><observation><VolcanicAshObservedOrEstimatedConditions gml:id="o" ${observation}</VolcanicAshObservedOrEstimatedConditions></observation>${forecasts}<remarks>LATEST REP</remarks>${moment("nextAdvisoryTime", "2026-01-01T07:00:00Z")}`,
  );

const ashForecast = (status: string, content = "") =>
  `<forecast><VolcanicAshForecastConditions gml:id="f" status="${status}">${instant("06")}${content}</VolcanicAshForecastConditions></forecast>`;

const SQUARE = ring("0 0 0 1 1 1 1 0 0 0");

describe("volcanicAshAdvisoriesToGeoJson", () => {
  const document = ashAdvisory(
    `isEstimated="true" status="PROVIDED">${instant("00")}${cloud("ObservedOrEstimated", volume(SQUARE, limits(FROM_GROUND, "200")))}`,
    ashForecast("PROVIDED", cloud("Forecast", volume(SQUARE, limits(FROM_GROUND, "350")))) +
      ashForecast("NO_VOLCANIC_ASH_EXPECTED"),
  );
  const ofAdvisory = {
    product: "volcanic-ash-advisory",
    centerId: "RJTD",
    centerName: "TOKYO",
    advisoryNumber: "2026/4",
    issuedAt: "2026-01-01T00:00:00Z",
    nextAdvisoryAt: "2026-01-01T07:00:00Z",
    remarks: "LATEST REP",
    qualifier: "KARYMSKY 1000-13",
    region: "RUSSIA",
  };

  it("has the volcano, the ash of now, and the ash that is expected", () => {
    const [volcano, now, later, ...others] = volcanicAshAdvisoriesToGeoJson(document).features;
    expect(others).toEqual([]);
    expect(volcano).toEqual({
      type: "Feature",
      geometry: { type: "Point", coordinates: [159, 54] },
      properties: { ...ofAdvisory, hazard: "VOLCANO", elevationFt: 5039 },
    });
    expect(now?.geometry.type).toBe("Polygon");
    expect(now?.properties).toEqual({
      ...ofAdvisory,
      hazard: "VA",
      validAt: "2026-01-01T00:00:00Z",
      isEstimated: true,
      baseFtMsl: 0,
      topFtMsl: 20000,
      movementDirection: "SE",
      movementSpeedKt: 20,
    });
    expect(later?.properties).toEqual({
      ...ofAdvisory,
      hazard: "VA",
      validAt: "2026-01-01T06:00:00Z",
      isForecast: true,
      baseFtMsl: 0,
      topFtMsl: 35000,
    });
  });

  it("says when there is no ash", () => {
    const { options, reports } = collecting();
    volcanicAshAdvisoriesToGeoJson(document, options);
    expect(reports).toEqual([
      {
        path: "reports[0]",
        message: "has no ash for 2026-01-01T06:00:00Z: NO_VOLCANIC_ASH_EXPECTED",
      },
    ]);
  });

  it("reports ash without an area", () => {
    const { options, reports } = collecting();
    const { features } = volcanicAshAdvisoriesToGeoJson(
      ashAdvisory(
        `status="NOT_IDENTIFIABLE">${instant("00")}<ashCloud xsi:nil="true" nilReason="${NIL}/missing"/>`,
        "",
      ),
      options,
    );
    expect(features.map(({ properties }) => properties.hazard)).toEqual(["VOLCANO"]);
    expect(reports.map(({ message }) => message)).toEqual([
      "has no ash for 2026-01-01T00:00:00Z: NOT_IDENTIFIABLE",
    ]);
  });
});

const cycloneAdvisory = (clouds: string) =>
  report(
    "TropicalCycloneAdvisory",
    `${center("issuingTropicalCycloneAdvisoryCentre", "MIAMI", "KNHC")}<tropicalCycloneName><metce:TropicalCyclone gml:id="y"><metce:name>GLORIA</metce:name></metce:TropicalCyclone></tropicalCycloneName><advisoryNumber>2026/13</advisoryNumber><observation><TropicalCycloneObservedConditions gml:id="o">${instant("00")}${point("tropicalCyclonePosition", "27.1 -73.1")}${clouds}<movement>MOVING</movement><movementDirection uom="deg">315</movementDirection><movementSpeed uom="km/h">20</movementSpeed><intensityChange>INTENSIFY</intensityChange><centralPressure uom="hPa">965</centralPressure><maximumSurfaceWindSpeed uom="m/s">22</maximumSurfaceWindSpeed></TropicalCycloneObservedConditions></observation><forecast><TropicalCycloneForecastConditions gml:id="f">${instant("06")}${point("tropicalCyclonePosition", "27.8 -73.8")}<maximumSurfaceWindSpeed uom="m/s">25</maximumSurfaceWindSpeed></TropicalCycloneForecastConditions></forecast><forecast><TropicalCycloneForecastConditions gml:id="g">${instant("12")}<tropicalCyclonePosition xsi:nil="true" nilReason="${NIL}/nothingOfOperationalSignificance"/><maximumSurfaceWindSpeed uom="N/A" xsi:nil="true" nilReason="${NIL}/nothingOfOperationalSignificance"/></TropicalCycloneForecastConditions></forecast><remarks nilReason="${NIL}/inapplicable"/><nextAdvisoryTime nilReason="${NIL}/inapplicable"/>`,
  );

describe("tropicalCycloneAdvisoriesToGeoJson", () => {
  it("has the center, its clouds, and where it is expected", () => {
    const { options, reports } = collecting();
    const { features } = tropicalCycloneAdvisoriesToGeoJson(
      cycloneAdvisory(
        `<cumulonimbusCloudLocation>${volume(circle("27.1 -73.1", 250, "[nmi_i]"), '<aixm:upperLimit uom="FL">500</aixm:upperLimit>')}</cumulonimbusCloudLocation>`,
      ),
      options,
    );
    const ofAdvisory = {
      product: "tropical-cyclone-advisory",
      centerId: "KNHC",
      centerName: "MIAMI",
      advisoryNumber: "2026/13",
      issuedAt: "2026-01-01T00:00:00Z",
      cycloneName: "GLORIA",
    };
    expect(features.map(({ properties }) => properties)).toEqual([
      {
        ...ofAdvisory,
        hazard: "TC",
        qualifier: "GLORIA",
        validAt: "2026-01-01T00:00:00Z",
        movementDirection: "NW",
        movementSpeedKt: 11,
        change: "INTSF",
        centralPressureHpa: 965,
        windSpeedKt: 43,
      },
      { ...ofAdvisory, hazard: "CB", validAt: "2026-01-01T00:00:00Z", topFtMsl: 50000 },
      {
        ...ofAdvisory,
        hazard: "TC",
        qualifier: "GLORIA",
        validAt: "2026-01-01T06:00:00Z",
        isForecast: true,
        windSpeedKt: 49,
      },
    ]);
    expect(features.map(({ geometry }) => geometry.type)).toEqual(["Point", "Polygon", "Point"]);
    expect(reports).toEqual([
      { path: "reports[0]", message: "has no position for 2026-01-01T12:00:00Z" },
    ]);
  });

  it("says that a cyclone does not move", () => {
    const still = cycloneAdvisory("");
    const [advisory] = still.reports;
    if (advisory?.kind !== "TropicalCycloneAdvisory") {
      throw new Error("no advisory");
    }
    const conditions = advisory.observation?.TropicalCycloneObservedConditions;
    if (conditions === undefined) {
      throw new Error("no conditions");
    }
    const { movementDirection: _direction, movementSpeed: _speed, ...others } = conditions;
    const [feature] = tropicalCycloneAdvisoriesToGeoJson({
      reports: [
        {
          ...advisory,
          observation: {
            TropicalCycloneObservedConditions: { ...others, movement: "STATIONARY" },
          },
        },
      ],
    }).features;
    expect(feature?.properties).toMatchObject({ movementSpeedKt: 0 });
    expect(feature?.properties).not.toHaveProperty("movementDirection");
  });
});

const intensity = (region: string) =>
  `<intensityAndRegion><SpaceWeatherIntensityAndRegion gml:id="x"><intensity>SEV</intensity><region><SpaceWeatherRegion gml:id="b"><location>${region}</location><locationIndicator xlink:href="http://codes.wmo.int/49-2/SpaceWxLocation/HNH"/></SpaceWeatherRegion></region></SpaceWeatherIntensityAndRegion></intensityAndRegion>`;

const spaceWeather = (region: string, effects = "<effect>HF_COM</effect>") =>
  spaceWeatherAdvisory(intensity(region), effects);

const spaceWeatherAdvisory = (
  content: string,
  effects: string,
  later = `<intensityAndRegion xsi:nil="true" nilReason="${NIL}/nothingOfOperationalSignificance"/>`,
) => {
  const collected = collecting();
  const { features } = spaceWeatherAdvisoriesToGeoJson(
    report(
      "SpaceWeatherAdvisory",
      `${center("issuingSpaceWeatherCentre", "DONLON", "XXSW")}<advisoryNumber>2026/1</advisoryNumber>${effects}<analysis><SpaceWeatherAnalysis gml:id="o" timeIndicator="OBSERVATION">${instant("00")}${content}</SpaceWeatherAnalysis></analysis><analysis><SpaceWeatherAnalysis gml:id="f" timeIndicator="FORECAST">${instant("06")}${later}</SpaceWeatherAnalysis></analysis>`,
    ),
    collected.options,
  );
  return { features, messages: collected.reports.map(({ message }) => message) };
};

const NOTHING_LATER = "has nothing for 2026-01-01T06:00:00Z: nothingOfOperationalSignificance";

/** Whether `position` is in an area without holes. */
function isIn([x = 0, y = 0]: Position, geometry: Polygon | MultiPolygon | Point | undefined) {
  const polygons =
    geometry?.type === "Polygon"
      ? [geometry.coordinates]
      : geometry?.type === "MultiPolygon"
        ? geometry.coordinates
        : [];
  return polygons.some(([edge = []]) =>
    edge.slice(1).reduce((inside, [bx = 0, by = 0], index) => {
      const [ax = 0, ay = 0] = edge[index] ?? [];
      return ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax ? !inside : inside;
    }, false),
  );
}

describe("spaceWeatherAdvisoriesToGeoJson", () => {
  it("has the effects, how strong they are, and where", () => {
    const { features, messages } = spaceWeather(
      volume(
        ring("80 -180 80 -170 85 -170 85 -180 80 -180"),
        '<aixm:lowerLimit uom="FL">400</aixm:lowerLimit>',
      ),
      "<effect>HF_COM</effect><effect>GNSS</effect>",
    );
    expect(features.map(({ properties }) => properties)).toEqual([
      {
        product: "space-weather-advisory",
        centerId: "XXSW",
        centerName: "DONLON",
        advisoryNumber: "2026/1",
        issuedAt: "2026-01-01T00:00:00Z",
        validAt: "2026-01-01T00:00:00Z",
        hazard: "HF COM AND GNSS",
        qualifier: "SEV",
        effects: ["HF_COM", "GNSS"],
        regions: ["HNH"],
        baseFtMsl: 40000,
      },
    ]);
    expect(messages).toEqual([NOTHING_LATER]);
  });

  it("follows a link to what was the same before", () => {
    const { features, messages } = spaceWeatherAdvisory(
      intensity(volume(SQUARE)),
      "<effect>GNSS</effect>",
      '<intensityAndRegion xlink:href="#x"/>',
    );
    expect(messages).toEqual([]);
    const [now, later] = features;
    expect(features).toHaveLength(2);
    expect(later?.geometry).toEqual(now?.geometry);
    expect(later?.properties).toEqual({
      ...now?.properties,
      validAt: "2026-01-01T06:00:00Z",
      isForecast: true,
    });
  });

  it("reports a link to what is not in the report", () => {
    const { messages } = spaceWeatherAdvisory(
      intensity(volume(SQUARE)),
      "",
      '<intensityAndRegion xlink:href="#other"/>',
    );
    expect(messages).toEqual(["has nothing for 2026-01-01T06:00:00Z: a link that leads nowhere"]);
  });

  it("has a band around the earth", () => {
    const [feature] = spaceWeather(volume(ring("60 180 90 180 90 -180 60 -180 60 180"))).features;
    expect(feature?.geometry.type).toBe("Polygon");
    for (const x of [-179, -90, 0, 90, 179]) {
      expect(isIn([x, 70], feature?.geometry)).toBe(true);
      expect(isIn([x, 50], feature?.geometry)).toBe(false);
    }
  });

  it("has an area around a pole", () => {
    const north = spaceWeather(volume(ring("80 -180 70 75 60 15 70 -75 80 -180"))).features[0];
    expect(isIn([15, 89], north?.geometry)).toBe(true);
    expect(isIn([-179, 89], north?.geometry)).toBe(true);
    expect(isIn([15, 62], north?.geometry)).toBe(true);
    expect(isIn([15, 58], north?.geometry)).toBe(false);
    expect(isIn([-179, 75], north?.geometry)).toBe(false);
    const south = spaceWeather(volume(ring("-70 0 -70 120 -70 -120 -70 0"))).features[0];
    expect(isIn([10, -89], south?.geometry)).toBe(true);
    expect(isIn([10, 0], south?.geometry)).toBe(false);
  });

  it.each([
    // The side of the day in summer of the south, with a pole in it.
    {
      at: "-16.71 70.94",
      inside: [
        [70, -16],
        [70, 70],
        [-110, -80],
        [0, 0],
      ],
      outside: [
        [-110, 0],
        [70, 80],
        [-110, -60],
      ],
    },
    {
      at: "20 170",
      inside: [
        [170, 20],
        [-10, 80],
        [-100, 10],
        [90, 10],
      ],
      outside: [
        [-10, 0],
        [-10, 60],
        [170, -80],
      ],
    },
    // At an equinox, nearly from pole to pole.
    {
      at: "0.2 -30",
      inside: [
        [-30, 0],
        [-30, 80],
        [-30, -80],
        [50, 0],
        [-110, 0],
      ],
      outside: [
        [150, 0],
        [150, 80],
        [150, -80],
      ],
    },
  ])("has half of the earth around $at", ({ at, inside, outside }) => {
    const [feature] = spaceWeather(volume(circle(at, 10_100))).features;
    expect(inside.filter((position) => !isIn(position, feature?.geometry))).toEqual([]);
    expect(outside.filter((position) => isIn(position, feature?.geometry))).toEqual([]);
  });

  it("reports a center that is not on the earth", () => {
    const { features, messages } = spaceWeather(volume(circle("9999 9999", 10_100)));
    expect(features).toEqual([]);
    expect(messages).toEqual([
      "has a position that is not on the earth",
      "has no position",
      NOTHING_LATER,
    ]);
  });
});
