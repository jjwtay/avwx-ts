import { readFileSync } from "node:fs";

import {
  airmetsToGeoJson,
  metarsToGeoJson,
  sigmetsToGeoJson,
  tafsToGeoJson,
} from "@avwx-ts/geojson/iwxxm";
import type { ToGeoJsonReport } from "@avwx-ts/geojson";
import { parseIwxxm } from "@avwx-ts/iwxxm-parser";
import { saxAdapter } from "@xmlez/adapter-sax";
import type { Position } from "geojson";
import { describe, expect, it } from "vitest";

const NAMESPACES =
  'xmlns="http://icao.int/iwxxm/2025-2" xmlns:gml="http://www.opengis.net/gml/3.2" xmlns:aixm="http://www.aixm.aero/schema/5.1.1" xmlns:metce="http://def.wmo.int/metce/2013" xmlns:xlink="http://www.w3.org/1999/xlink" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"';
const NIL = "http://codes.wmo.int/common/nil";

const parse = (xml: string) => parseIwxxm(xml, saxAdapter, { errors: "throw" });

/** An answer of AWC, of the tests of the parser, with `from` replaced. */
const answer = (name: string, from = "", to = "") =>
  parse(
    readFileSync(
      new URL(`../../iwxxm-parser/tests/fixtures/${name}.xml`, import.meta.url),
      "utf8",
    ).replaceAll(from, from === "" ? "" : to),
  );

const report = (kind: string, content: string) =>
  parse(
    `<${kind} ${NAMESPACES} gml:id="r" reportStatus="NORMAL" permissibleUsage="NON-OPERATIONAL"${kind === "METAR" ? ' automatedStation="true"' : ""}><issueTime><gml:TimeInstant gml:id="i"><gml:timePosition>2026-01-01T00:00:00Z</gml:timePosition></gml:TimeInstant></issueTime>${content}</${kind}>`,
  );

const AERODROME = `<aerodrome><aixm:AirportHeliport gml:id="a"><aixm:timeSlice><aixm:AirportHeliportTimeSlice gml:id="s"><gml:validTime/><aixm:interpretation>SNAPSHOT</aixm:interpretation><aixm:designator>XXXX</aixm:designator><aixm:ARP><aixm:ElevatedPoint gml:id="p" srsDimension="2" srsName="http://www.opengis.net/def/crs/EPSG/0/4326"><gml:pos>10 20</gml:pos><aixm:elevation uom="FT">1000</aixm:elevation></aixm:ElevatedPoint></aixm:ARP></aixm:AirportHeliportTimeSlice></aixm:timeSlice></aixm:AirportHeliport></aerodrome>`;

const period = (from: string, to: string, name = "phenomenonTime") =>
  `<${name}><gml:TimePeriod gml:id="t${from}${name}"><gml:beginPosition>2026-01-${from}:00:00Z</gml:beginPosition><gml:endPosition>2026-01-${to}:00:00Z</gml:endPosition></gml:TimePeriod></${name}>`;

const metar = (observation: string, isCavok = false) =>
  report(
    "METAR",
    `${AERODROME}<observationTime><gml:TimeInstant gml:id="o"><gml:timePosition>2026-01-01T00:00:00Z</gml:timePosition></gml:TimeInstant></observationTime><observation><MeteorologicalAerodromeObservation gml:id="m" cloudAndVisibilityOK="${isCavok}"><airTemperature uom="Cel">-5</airTemperature><dewpointTemperature uom="N/A" xsi:nil="true" nilReason="${NIL}/notObservable"/><qnh uom="hPa">1013</qnh>${observation}</MeteorologicalAerodromeObservation></observation>`,
  );

const wind = (speed: string, uom: string) =>
  `<surfaceWind><AerodromeSurfaceWind variableWindDirection="false"><meanWindDirection uom="deg">240</meanWindDirection><meanWindSpeed uom="${uom}">${speed}</meanWindSpeed></AerodromeSurfaceWind></surfaceWind>`;

const visibility = (meters: number) =>
  `<visibility><AerodromeHorizontalVisibility><prevailingVisibility uom="m">${meters}</prevailingVisibility></AerodromeHorizontalVisibility></visibility>`;

const propertiesOf = (document: ReturnType<typeof parse>) =>
  metarsToGeoJson(document).features[0]?.properties;

const layer = (cover: string, feet: number, type = "") =>
  `<layer><CloudLayer><amount xlink:href="http://codes.wmo.int/49-2/CloudAmountReportedAtAerodrome/${cover}"/><base uom="[ft_i]">${feet}</base>${type}</CloudLayer></layer>`;

const nil = (reason: string) => `<cloud xsi:nil="true" nilReason="${NIL}/${reason}"/>`;

describe("metarsToGeoJson", () => {
  it("converts METARs of AWC", () => {
    const { features } = metarsToGeoJson(answer("metars"));
    const saez = features.find(({ properties }) => properties.stationId === "SAEZ");
    expect(saez).toEqual({
      type: "Feature",
      geometry: { type: "Point", coordinates: [-58.536, -34.822] },
      properties: {
        product: "metar",
        stationId: "SAEZ",
        observedAt: "2026-12-26T23:00:00.000Z",
        reportType: "METAR",
        visibilitySm: 6.21,
        windDirectionDeg: 230,
        windSpeedKt: 6,
        altimeterInHg: 29.85,
        temperatureC: 25,
        dewpointC: 11,
        elevationM: 16,
      },
    });
  });

  it("converts the units, and leaves out what is not known", () => {
    const properties = propertiesOf(metar(`${wind("10", "m/s")}${visibility(1600)}`));
    expect(properties).toMatchObject({
      stationId: "XXXX",
      windDirectionDeg: 240,
      windSpeedKt: 19,
      visibilitySm: 0.99,
      altimeterInHg: 29.91,
      temperatureC: -5,
      elevationM: 304.8,
    });
    expect(properties).not.toHaveProperty("dewpointC");
    expect(properties).not.toHaveProperty("windIsVariable");
    expect(propertiesOf(metar(wind("36", "km/h")))?.windSpeedKt).toBe(19);
  });

  it("reports a unit that it does not know", () => {
    const reports: ToGeoJsonReport[] = [];
    const document = metar(wind("10", "furlong"));
    const { features } = metarsToGeoJson(document, { onReport: (r) => reports.push(r) });
    expect(features[0]?.properties).not.toHaveProperty("windSpeedKt");
    expect(reports).toEqual([{ path: "reports[0]", message: "has the unknown unit furlong" }]);
  });

  it("takes CAVOK as good weather", () => {
    expect(propertiesOf(metar(wind("4", "[kn_i]"), true))).toMatchObject({
      visibilitySm: 6.21,
      visibilityIsMore: true,
      clouds: [{ cover: "CAVOK" }],
      flightCategory: "VFR",
    });
  });

  it("has the weather, the clouds and the ceiling", () => {
    const weather = ["-RA", "BR"]
      .map((code) => `<presentWeather xlink:href="http://codes.wmo.int/306/4678/${code}"/>`)
      .join("");
    const cb = '<cloudType xlink:href="http://codes.wmo.int/49-2/SigConvectiveCloudType/CB"/>';
    const cloud = `<cloud><AerodromeCloud>${layer("FEW", 800, cb)}${layer("BKN", 900)}</AerodromeCloud></cloud>`;
    expect(
      propertiesOf(metar(`${wind("4", "[kn_i]")}${visibility(4000)}${weather}${cloud}`)),
    ).toMatchObject({
      weather: "-RA BR",
      clouds: [
        { cover: "FEW", baseFtAgl: 800, type: "CB" },
        { cover: "BKN", baseFtAgl: 900 },
      ],
      ceilingFtAgl: 900,
      flightCategory: "IFR",
    });
  });

  it("knows no significant clouds from clouds that are not known, and a hidden sky", () => {
    const cloudsWith = (cloud: string) =>
      propertiesOf(metar(`${wind("4", "[kn_i]")}${cloud}`))?.clouds;
    expect(cloudsWith(nil("nothingOfOperationalSignificance"))).toEqual([{ cover: "NSC" }]);
    expect(cloudsWith(nil("notDetectedByAutoSystem"))).toEqual([{ cover: "NCD" }]);
    expect(cloudsWith(nil("notObservable"))).toBeUndefined();
    const hidden =
      '<cloud><AerodromeCloud><verticalVisibility uom="m">61</verticalVisibility></AerodromeCloud></cloud>';
    expect(propertiesOf(metar(`${wind("4", "[kn_i]")}${hidden}`))).toMatchObject({
      verticalVisibilityFt: 200,
      clouds: [{ cover: "OVX", baseFtAgl: 200 }],
    });
  });

  it("only has METARs", () => {
    expect(metarsToGeoJson(answer("tafs")).features).toEqual([]);
  });
});

const forecast = (name: string, time: string, change = "", content = "") =>
  `<${name}><MeteorologicalAerodromeForecast gml:id="f${name}${change}"${change && ` changeIndicator="${change}"`} cloudAndVisibilityOK="false">${time}${content}</MeteorologicalAerodromeForecast></${name}>`;

describe("tafsToGeoJson", () => {
  it("converts TAFs of AWC", () => {
    const { features } = tafsToGeoJson(answer("tafs"));
    const [first, second] = features.filter(({ properties }) => properties.stationId === "KJFK");
    expect(first).toMatchObject({
      geometry: { type: "Point", coordinates: [-73.76394, 40.63916] },
      properties: {
        product: "taf",
        validFrom: "2026-12-27T00:00:00.000Z",
        validTo: "2026-12-27T06:00:00.000Z",
        tafValidTo: "2026-12-28T06:00:00.000Z",
        visibilitySm: 6,
        visibilityIsMore: true,
        windSpeedKt: 14,
        clouds: [
          { cover: "FEW", baseFtAgl: 12000 },
          { cover: "SCT", baseFtAgl: 25000 },
        ],
        flightCategory: "VFR",
      },
    });
    expect(first?.properties).not.toHaveProperty("change");
    expect(second?.properties.change).toBe("FM");
  });

  it("has when changes are valid, as AWC has it", () => {
    const nsw = `<weather nilReason="${NIL}/nothingOfOperationalSignificance"/>`;
    const document = report(
      "TAF",
      `${AERODROME}${period("01T00", "02T00", "validPeriod")}` +
        forecast("baseForecast", '<phenomenonTime xlink:href="#t01T00validPeriod"/>') +
        forecast("changeForecast", period("01T04", "01T06"), "BECOMING", nsw) +
        forecast(
          "changeForecast",
          period("01T05", "01T09"),
          "PROBABILITY_30_TEMPORARY_FLUCTUATIONS",
        ) +
        forecast("changeForecast", period("01T10", "02T00"), "FROM") +
        forecast("changeForecast", period("01T12", "01T14"), "PROBABILITY_40"),
    );
    const { features } = tafsToGeoJson(document);
    expect(
      features.map(({ properties: p }) => [
        p.change,
        p.probabilityPercent,
        p.validFrom?.slice(8, 13),
        p.changeCompleteAt?.slice(8, 13),
        p.validTo?.slice(8, 13),
        p.weather,
      ]),
    ).toEqual([
      [undefined, undefined, "01T00", undefined, "01T04", undefined],
      ["BECMG", undefined, "01T04", "01T06", "01T10", "NSW"],
      ["TEMPO", 30, "01T05", undefined, "01T09", undefined],
      ["FM", undefined, "01T10", undefined, "02T00", undefined],
      ["PROB", 40, "01T12", undefined, "01T14", undefined],
    ]);
  });

  it("does not say when a gradual change of AWC is complete, which writes another time", () => {
    const changes = tafsToGeoJson(answer("tafs", '"FROM"', '"BECOMING"'))
      .features.map(({ properties }) => properties)
      .filter(({ change }) => change === "BECMG");
    expect(changes.length).toBeGreaterThan(0);
    expect(changes.filter(({ changeCompleteAt }) => changeCompleteAt !== undefined)).toEqual([]);
  });

  it("reports a TAF without a forecast", () => {
    const reports: ToGeoJsonReport[] = [];
    tafsToGeoJson(report("TAF", AERODROME), { onReport: (r) => reports.push(r) });
    expect(reports).toEqual([{ path: "reports[0]", message: "has no forecast" }]);
  });
});

const ring = (positions: string) =>
  `<gml:LinearRing><gml:posList>${positions}</gml:posList></gml:LinearRing>`;

const area = (exterior: string, limits = "") =>
  `<geometry><aixm:AirspaceVolume gml:id="v">${limits}<aixm:horizontalProjection><aixm:Surface gml:id="u" srsDimension="2" srsName="http://www.opengis.net/def/crs/EPSG/0/4326"><gml:patches><gml:PolygonPatch><gml:exterior>${exterior}</gml:exterior></gml:PolygonPatch></gml:patches></aixm:Surface></aixm:horizontalProjection></aixm:AirspaceVolume></geometry>`;

const UNIT = (designator: string) =>
  `<issuingAirTrafficServicesUnit><aixm:Unit gml:id="n"><aixm:timeSlice><aixm:UnitTimeSlice gml:id="ns"><gml:validTime/><aixm:interpretation>SNAPSHOT</aixm:interpretation><aixm:designator>${designator}</aixm:designator></aixm:UnitTimeSlice></aixm:timeSlice></aixm:Unit></issuingAirTrafficServicesUnit>`;

const phenomenon = (list: string, code: string) =>
  `<phenomenon xlink:href="http://codes.wmo.int/49-2/${list}/${code}"/>`;

const HEAD = `${UNIT("XXFI")}<sequenceNumber>3</sequenceNumber>${period("01T00", "01T06", "validPeriod")}`;

const instant = (hour: string) =>
  `<phenomenonTime><gml:TimeInstant gml:id="h${hour}"><gml:timePosition>2026-01-01T${hour}:00:00Z</gml:timePosition></gml:TimeInstant></phenomenonTime>`;

/** A SIGMET with one observed condition, and a position that is expected at 06:00. */
const sigmet = (code: string, condition: string, expected = "", kind = "SIGMET", end = "") =>
  report(
    kind,
    `${HEAD}${phenomenon("SigWxPhenomena", code)}<analysisCollection><analysisAndForecastPositionAnalysis gml:id="c"><analysis><SIGMETEvolvingConditionCollection gml:id="d" timeIndicator="OBSERVATION">${instant("00")}<member><SIGMETEvolvingCondition gml:id="e" intensityChange="WEAKEN">${condition}</SIGMETEvolvingCondition></member></SIGMETEvolvingConditionCollection></analysis>${expected && `<forecastPositionAnalysis><SIGMETPositionCollection gml:id="g">${instant("06")}<member><SIGMETPosition gml:id="j">${expected}</SIGMETPosition></member></SIGMETPositionCollection></forecastPositionAnalysis>`}</analysisAndForecastPositionAnalysis></analysisCollection>${end}`,
  );

const point = (name: string, position: string) =>
  `<${name}><gml:Point gml:id="q" srsName="http://www.opengis.net/def/crs/EPSG/0/4326"><gml:pos>${position}</gml:pos></gml:Point></${name}>`;

describe("sigmetsToGeoJson", () => {
  it("converts a SIGMET of the United States", () => {
    const [feature] = sigmetsToGeoJson(answer("us-sigmets")).features;
    expect(feature).toMatchObject({
      geometry: { type: "Polygon" },
      properties: {
        product: "sigmet",
        firId: "KKCI",
        seriesId: "YANKEE 4",
        hazard: "TURB",
        topFtMsl: 12000,
        validTo: "2026-12-27T02:23:00.000Z",
      },
    });
    expect(feature?.geometry).toHaveProperty(["coordinates", 0, 0], [-120.125, 48.857]);
  });

  it("converts the international SIGMETs of AWC", () => {
    const { features } = sigmetsToGeoJson(answer("sigmets"));
    expect(features.map(({ properties }) => properties.hazard).toSorted()).toHaveLength(2);
    expect(features.every(({ properties }) => (properties.topFtMsl ?? 0) > 0)).toBe(true);
  });

  it("has the hazard, its heights, its movement and its change", () => {
    const limits =
      '<aixm:upperLimit uom="FL">390</aixm:upperLimit><aixm:lowerLimit>GND</aixm:lowerLimit>';
    const moving = `${area(ring("0 0 0 10 10 10 10 0 0 0"), limits)}<directionOfMotion uom="deg">292</directionOfMotion><speedOfMotion uom="km/h">37</speedOfMotion>`;
    expect(sigmetsToGeoJson(sigmet("EMBD_TSGR", moving)).features).toEqual([
      {
        type: "Feature",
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
          ],
        },
        properties: {
          product: "sigmet",
          firId: "XXFI",
          seriesId: "3",
          validFrom: "2026-01-01T00:00:00Z",
          validTo: "2026-01-01T06:00:00Z",
          hazard: "TSGR",
          qualifier: "EMBD",
          baseFtMsl: 0,
          topFtMsl: 39000,
          movementDirection: "WNW",
          movementSpeedKt: 20,
          change: "WKN",
        },
      },
    ]);
  });

  it.each([
    ["SEV_TURB", "TURB", "SEV"],
    ["SEV_ICE_FZRA", "ICE", "SEV FZRA"],
    ["RDOACT_CLD", "RDOACT CLD", undefined],
    ["VA", "VA", undefined],
    ["HVY_SS", "SS", "HVY"],
  ])("reads %s as AWC writes it", (code, hazard, qualifier) => {
    const [feature] = sigmetsToGeoJson(sigmet(code, area(ring("0 0 0 1 1 1 0 0")))).features;
    expect(feature?.properties.hazard).toBe(hazard);
    expect(feature?.properties.qualifier).toBe(qualifier);
  });

  it("draws the circle around a cyclone, and has where it is expected", () => {
    const circle = area(
      `<gml:Ring><gml:curveMember><gml:Curve gml:id="w"><gml:segments><gml:CircleByCenterPoint numArc="1"><gml:pos>0 179</gml:pos><gml:radius uom="[nmi_i]">120</gml:radius></gml:CircleByCenterPoint></gml:segments></gml:Curve></gml:curveMember></gml:Ring>`,
    );
    const cyclone =
      '<tropicalCyclone><metce:TropicalCyclone gml:id="y"><metce:name>GLORIA</metce:name></metce:TropicalCyclone></tropicalCyclone>';
    const [now, next, ...others] = sigmetsToGeoJson(
      sigmet(
        "TC",
        `${point("tropicalCyclonePosition", "0 179")}${circle}`,
        `${point("tropicalCyclonePosition", "1 180")}<geometry nilReason="${NIL}/inapplicable"/>`,
        "TropicalCycloneSIGMET",
        cyclone,
      ),
    ).features;
    expect(others).toEqual([]);
    expect(now?.properties).toMatchObject({ hazard: "TC", qualifier: "GLORIA" });
    expect(now?.properties).not.toHaveProperty("expectedAt");
    // It crosses the antimeridian. 120 nautical miles are 2 degrees.
    expect(now?.geometry.type).toBe("MultiPolygon");
    const positions = (now?.geometry.type === "MultiPolygon" ? now.geometry.coordinates : [])
      .flat(2)
      .map((position: Position) => position);
    expect(Math.max(...positions.map(([, latitude = 0]) => latitude))).toBeCloseTo(2, 1);
    expect(Math.min(...positions.map(([x = 0]) => (x < 0 ? x + 360 : x)))).toBeCloseTo(177, 1);
    expect(next).toMatchObject({
      geometry: { type: "Point", coordinates: [180, 1] },
      properties: { expectedAt: "2026-01-01T06:00:00Z", hazard: "TC" },
    });
  });

  it("has the area that is expected later", () => {
    const { features } = sigmetsToGeoJson(
      sigmet("VA", area(ring("0 0 0 1 1 1 0 0")), area(ring("5 5 5 6 6 6 5 5"))),
    );
    expect(features.map(({ properties }) => properties.expectedAt)).toEqual([
      undefined,
      "2026-01-01T06:00:00Z",
    ]);
    expect(features[1]?.properties).not.toHaveProperty("change");
  });

  it("reports one without an area, such as one that cancels another", () => {
    const reports: ToGeoJsonReport[] = [];
    const { features } = sigmetsToGeoJson(report("SIGMET", HEAD), {
      onReport: (r) => reports.push(r),
    });
    expect(features).toEqual([]);
    expect(reports).toEqual([{ path: "reports[0]", message: "has no position" }]);
  });
});

const airmet = (code: string, more: string) =>
  airmetsToGeoJson(
    report(
      "AIRMET",
      `${HEAD}${phenomenon("AirWxPhenomena", code)}<analysis><AIRMETEvolvingConditionCollection gml:id="d" timeIndicator="FORECAST">${instant("00")}<member><AIRMETEvolvingCondition gml:id="e" intensityChange="NO_CHANGE">${area(ring("0 0 0 1 1 1 0 0"))}${more}</AIRMETEvolvingCondition></member></AIRMETEvolvingConditionCollection></analysis>`,
    ),
  ).features[0]?.properties;

describe("airmetsToGeoJson", () => {
  it("has the wind and the visibility that it is about", () => {
    expect(
      airmet(
        "SFC_WIND",
        '<surfaceWindDirection uom="deg">310</surfaceWindDirection><surfaceWindSpeed uom="[kn_i]">35</surfaceWindSpeed>',
      ),
    ).toMatchObject({
      product: "airmet",
      hazard: "SFC_WND",
      windDirectionDeg: 310,
      windSpeedKt: 35,
      change: "NC",
    });
    expect(
      airmet(
        "SFC_VIS",
        '<surfaceVisibility uom="m">1500</surfaceVisibility><surfaceVisibilityCause xlink:href="http://codes.wmo.int/49-2/WeatherCausingVisibilityReduction/BR"/>',
      ),
    ).toMatchObject({ hazard: "SFC_VIS", visibilitySm: 0.93, weather: "BR" });
  });

  it("has the hazards by the codes of G-AIRMETs", () => {
    expect(airmet("MT_OBSC", "")?.hazard).toBe("MT_OBSC");
    expect(airmet("ISOL_TS", "")).toMatchObject({ hazard: "TS", qualifier: "ISOL" });
    expect(airmet("BKN_CLD", "")).toMatchObject({ hazard: "CLD", qualifier: "BKN" });
  });
});
