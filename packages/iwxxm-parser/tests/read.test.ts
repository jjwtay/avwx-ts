import type { IwxxmReport } from "@avwx-ts/iwxxm";
import { parseIwxxm } from "@avwx-ts/iwxxm-parser";
import {
  buildMeteorologicalBulletin,
  buildTAF,
  parseLinearRing,
  parseTAF,
} from "@avwx-ts/iwxxm-parser/elements";
import { type XmlAdapter, XmlDataError, type XmlReadReport } from "@xmlez/adapter";
import { describe, expect, it } from "vitest";

import { ADAPTERS } from "./helpers/adapters.js";
import { fixture } from "./helpers/fixture.js";

const NAMESPACES =
  'xmlns:c="http://def.wmo.int/collect/2014" xmlns="http://icao.int/iwxxm/2025-2" xmlns:gml="http://www.opengis.net/gml/3.2" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:aixm="http://www.aixm.aero/schema/5.1.1"';

/** The position of the airport of a report, as the document writes it. */
function positionOf(report: IwxxmReport | undefined): readonly number[] | undefined {
  if (report?.kind !== "METAR" && report?.kind !== "TAF") {
    return undefined;
  }
  const slice = report.aerodrome.AirportHeliport?.timeSlice[0]?.AirportHeliportTimeSlice;
  const point = slice?.ARP;
  return point && "ElevatedPoint" in point ? point.ElevatedPoint?.pos?.value : undefined;
}

const wind = (AerodromeSurfaceWind: object) => ({ surfaceWind: { AerodromeSurfaceWind } });

const visibility = (meters: number) =>
  `<iwxxm:prevailingVisibility uom="m">${meters}</iwxxm:prevailingVisibility>`;

/** The visibility of a TAF that has `written` for it. */
function visibilityFor(written: string, adapter: XmlAdapter, centre = "NWS/AWC") {
  const xml = fixture("tafs")
    .replaceAll("NWS/AWC", centre)
    .replaceAll(
      /<iwxxm:prevailingVisibility .*?<\/iwxxm:prevailingVisibility>(?:<iwxxm:prevailingVisibilityOperator>ABOVE<\/iwxxm:prevailingVisibilityOperator>)?/gs,
      written,
    );
  const [taf] = parseIwxxm(xml, adapter, { errors: "throw" }).reports;
  return taf?.kind === "TAF"
    ? taf.baseForecast?.MeteorologicalAerodromeForecast?.prevailingVisibility?.value
    : undefined;
}

describe.each(ADAPTERS)("parseIwxxm with %s", (_name, adapter) => {
  it.each([
    ["metar", ["METAR"]],
    ["metars", ["METAR", "METAR"]],
    ["tafs", ["TAF", "TAF"]],
    ["sigmets", ["VolcanicAshSIGMET", "SIGMET"]],
    ["us-sigmets", ["SIGMET", "SIGMET"]],
  ])("reads all of the %s of AWC", (name, kinds) => {
    const reports: XmlReadReport[] = [];
    const document = parseIwxxm(fixture(name), adapter, { onReport: (r) => reports.push(r) });
    expect(document.reports.map(({ kind }) => kind).toSorted()).toEqual(kinds.toSorted());
    expect(reports).toEqual([]);
    expect(parseIwxxm(fixture(name), adapter, { errors: "throw" })).toEqual(document);
  });

  it("reads every cloud layer of a TAF of AWC", () => {
    const [taf] = parseIwxxm(fixture("tafs"), adapter).reports.filter(({ kind }) => kind === "TAF");
    const forecast =
      taf?.kind === "TAF" ? taf.baseForecast?.MeteorologicalAerodromeForecast : undefined;
    const cloud = forecast?.cloud;
    const layers =
      cloud && "AerodromeCloudForecast" in cloud ? cloud.AerodromeCloudForecast?.layer : undefined;
    const written =
      /<iwxxm:baseForecast>.*?<\/iwxxm:baseForecast>/s.exec(fixture("tafs"))?.[0] ?? "";
    expect(layers?.length).toBe(written.match(/<iwxxm:CloudLayer>/g)?.length);
    expect(layers?.length).toBeGreaterThan(0);
  });

  it("gives the latitude first, also in a METAR of AWC, which has the longitude first", () => {
    const [metar] = parseIwxxm(fixture("metar"), adapter).reports;
    expect(fixture("metar")).toContain("<gml:pos>-0.461 51.477<");
    expect(positionOf(metar)).toEqual([51.477, -0.461]);
    const positions = parseIwxxm(fixture("tafs"), adapter).reports.map(positionOf);
    expect(positions).toContainEqual([40.63916, -73.76394]);
  });

  it("reads what AWC writes in another way in a METAR", () => {
    const { reports } = parseIwxxm(fixture("metar-problems"), adapter, { errors: "throw" });
    const [KTIX, CYGL, LSZS, FYLZ] = ["KTIX", "CYGL", "LSZS", "FYLZ"].map((id) =>
      reports
        .filter((report) => report.kind === "METAR" || report.kind === "SPECI")
        .find(({ aerodrome }) => JSON.stringify(aerodrome).includes(`"${id}"`)),
    );
    const missing = { nil: true, nilReason: "missing" };
    // VV018, in an element of its own.
    expect(CYGL?.observation).toMatchObject({
      MeteorologicalAerodromeObservation: {
        cloud: { AerodromeCloud: { verticalVisibility: { uom: "[ft_i]", value: 1800 } } },
      },
    });
    // VRB01KT, as a wind from 0 degrees.
    expect(LSZS?.observation).toMatchObject({
      MeteorologicalAerodromeObservation: wind({
        variableWindDirection: true,
        meanWindSpeed: { value: 1 },
      }),
    });
    expect(JSON.stringify(LSZS?.observation)).not.toContain("meanWindDirection");
    // No temperatures, as empty elements.
    expect(KTIX?.observation).toMatchObject({
      MeteorologicalAerodromeObservation: {
        ...wind({ meanWindDirection: { value: 30 } }),
        airTemperature: missing,
        dewpointTemperature: missing,
      },
    });
    // No wind, and no element for it.
    expect(FYLZ?.observation).toMatchObject({
      MeteorologicalAerodromeObservation: { airTemperature: { value: 19 }, surfaceWind: missing },
    });
  });

  it("reads the visibility in a TAF of AWC, which is a hundred times what it is", () => {
    const above = "<iwxxm:prevailingVisibilityOperator>ABOVE</iwxxm:prevailingVisibilityOperator>";
    expect(visibilityFor(visibility(500505), adapter)).toBe(5005);
    expect(visibilityFor(visibility(14484), adapter)).toBe(145);
    expect(visibilityFor(`${visibility(9656)}${above}`, adapter)).toBe(9656);
    expect(visibilityFor(visibility(500505), adapter, "Another centre")).toBe(500505);
    // This can be 80 meters, or 8 kilometers when AWC corrects it.
    expect(visibilityFor(visibility(8047), adapter)).toBeUndefined();
  });

  it("reads the issue time and the limits of a SIGMET of the United States", () => {
    const [sigmet] = parseIwxxm(fixture("us-sigmets"), adapter).reports;
    expect(sigmet).toMatchObject({
      kind: "SIGMET",
      issueTime: { TimeInstant: { timePosition: { value: "2026-12-26T22:23:46.133Z" } } },
      issuingAirTrafficServicesUnit: { nilReason: "missing" },
    });
    expect(JSON.stringify(sigmet)).toContain('"upperLimit":{"uom":"FT","value":"12000"}');
  });

  it("does not say what the unit of a limit is for others", () => {
    const xml = fixture("us-sigmets").replaceAll("NWS/AWC", "Another centre");
    expect(JSON.stringify(parseIwxxm(xml, adapter))).not.toContain('"uom":"FT"');
  });

  it("leaves a position that can only have the latitude first", () => {
    const xml = fixture("metar").replace("-0.461 51.477", "35.553 139.781");
    expect(positionOf(parseIwxxm(xml, adapter).reports[0])).toEqual([35.553, 139.781]);
  });

  it("leaves the positions of others", () => {
    const xml = fixture("metar").replace("NWS/AWC", "Another centre");
    expect(positionOf(parseIwxxm(xml, adapter).reports[0])).toEqual([-0.461, 51.477]);
  });

  it("gives the identifier of a bulletin, when it has one", () => {
    expect(parseIwxxm(fixture("metars"), adapter).bulletinIdentifier).toMatch(/^KKCI_/);
    expect(parseIwxxm(fixture("sigmets"), adapter)).not.toHaveProperty("bulletinIdentifier");
    expect(parseIwxxm(fixture("metar"), adapter)).not.toHaveProperty("bulletinIdentifier");
  });

  it("reads a bulletin that is as the schema has it, with other prefixes", () => {
    const { reports } = parseIwxxm(fixture("metars"), adapter);
    const xml = buildMeteorologicalBulletin(
      {
        kind: "MeteorologicalBulletin",
        id: "bulletin",
        bulletinIdentifier: "A_LAXX00XXXX.xml",
        meteorologicalInformation: reports
          .filter((report) => report.kind === "METAR")
          .map((report) => ({ AbstractFeature: { ...report, translationCentreName: "Other" } })),
      },
      adapter,
      { prefixes: { "http://icao.int/iwxxm/2025-2": "i", "http://def.wmo.int/collect/2014": "c" } },
    );
    expect(xml).toContain("<i:METAR");
    const again = parseIwxxm(xml, adapter, { errors: "throw" });
    expect(again.bulletinIdentifier).toBe("A_LAXX00XXXX.xml");
    expect(again.reports.map(positionOf)).toEqual(reports.map(positionOf));
  });

  it.each(["metars", "metar-problems", "tafs", "us-sigmets"])(
    "reads %s again after writing them, but the raw text, when it is told not to repair them again",
    (name) => {
      const { reports } = parseIwxxm(fixture(name), adapter);
      const xml = buildMeteorologicalBulletin(
        {
          kind: "MeteorologicalBulletin",
          id: "b",
          bulletinIdentifier: "b",
          meteorologicalInformation: reports.map((AbstractFeature) => ({ AbstractFeature })),
        },
        adapter,
      );
      expect(parseIwxxm(xml, adapter, { errors: "throw", repairs: false }).reports).toEqual(
        reports.map((report) => ({ ...report, rawText: undefined })),
      );
    },
  );

  it("keeps why a value is missing", () => {
    const nil = "http://codes.wmo.int/common/nil/nothingOfOperationalSignificance";
    const xml = fixture("metar").replace(
      /<iwxxm:airTemperature.*?<\/iwxxm:airTemperature>/s,
      `<iwxxm:airTemperature uom="N/A" xsi:nil="true" nilReason="${nil}"/>`,
    );
    const [metar] = parseIwxxm(xml, adapter, { errors: "throw" }).reports;
    const observation = metar?.kind === "METAR" ? metar.observation : undefined;
    expect(observation).toMatchObject({
      MeteorologicalAerodromeObservation: { airTemperature: { nil: true, nilReason: nil } },
    });
  });

  it("leaves out what it cannot read, and reports it", () => {
    const xml = fixture("metar").replace("<iwxxm:issueTime>", "<iwxxm:extra/><iwxxm:issueTime>");
    const reports: XmlReadReport[] = [];
    const document = parseIwxxm(xml, adapter, { onReport: (report) => reports.push(report) });
    expect(document).toEqual(parseIwxxm(fixture("metar"), adapter));
    expect(reports.map(({ reason, path }) => [reason, path])).toEqual([
      ["unknownElement", "/METAR/extra"],
    ]);
  });

  it("reports a feature of a bulletin that is not a report", () => {
    const xml = `<c:MeteorologicalBulletin ${NAMESPACES} gml:id="b"><c:meteorologicalInformation><aixm:Unit gml:id="u"><aixm:timeSlice/></aixm:Unit></c:meteorologicalInformation><c:bulletinIdentifier>x</c:bulletinIdentifier></c:MeteorologicalBulletin>`;
    const reports: XmlReadReport[] = [];
    const onReport = (report: XmlReadReport) => reports.push(report);
    expect(parseIwxxm(xml, adapter, { onReport }).reports).toEqual([]);
    expect(reports).toContainEqual(
      expect.objectContaining({ reason: "unknownElement", name: "Unit" }),
    );
  });

  it("throws for another document, and says which version it reads", () => {
    expect(() => parseIwxxm("<html><body/></html>", adapter)).toThrow(XmlDataError);
    const old = fixture("metar").replaceAll("iwxxm/2025-2", "iwxxm/2023-1");
    expect(() => parseIwxxm(old, adapter)).toThrow(/2025-2.*2023-1/);
  });
});

describe("the elements", () => {
  it("are read and written on their own", () => {
    const [, adapter] = ADAPTERS[1]!;
    const taf = parseIwxxm(fixture("tafs"), adapter).reports.find((r) => r.kind === "TAF");
    // The text is in a comment, which they neither read nor write.
    expect(taf?.kind === "TAF" && parseTAF(buildTAF(taf, adapter), adapter)).toEqual({
      ...taf,
      rawText: undefined,
    });
  });

  it("count the elements with the same name in the path of a report", () => {
    const [, adapter] = ADAPTERS[1]!;
    const xml = `<gml:LinearRing ${NAMESPACES}><gml:pos>1 2</gml:pos><gml:pointProperty/><gml:pos>x</gml:pos></gml:LinearRing>`;
    const paths: string[] = [];
    parseLinearRing(xml, adapter, {
      errors: "report",
      onReport: ({ path }) => paths.push(path),
    });
    expect(paths).toEqual(["/LinearRing/pos[1]"]);
  });
});
