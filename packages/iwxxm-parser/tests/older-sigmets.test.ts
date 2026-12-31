import type { IwxxmDocument } from "@avwx-ts/iwxxm";
import { describe, expect, it } from "vitest";

import { ADAPTERS } from "./helpers/adapters.js";
import { only, readAndTold, report, TIME } from "./helpers/older-reports.js";

const sigmet = (kind: string, content: string) =>
  report(
    kind,
    "3.0",
    `<issuingAirTrafficServicesUnit/><originatingMeteorologicalWatchOffice/><validPeriod/>${content}`,
  );

const position = (latitude: number) =>
  `<tropicalCyclonePosition><gml:Point gml:id="p${latitude}"><gml:pos>${latitude} -73.1</gml:pos></gml:Point></tropicalCyclonePosition>`;

/** What is observed about `subject`, with an area for each of `areas`. */
const observed = (kind: string, id: string, subject = "", areas = [id], extra = "") =>
  `<analysis><${kind}EvolvingConditionCollection gml:id="o${id}" timeIndicator="OBSERVATION"${subject}><phenomenonTime>${TIME}</phenomenonTime>${areas.map((area) => `<member><SIGMETEvolvingCondition gml:id="${area}" intensityChange="NO_CHANGE"><geometry/></SIGMETEvolvingCondition></member>`).join("")}${extra}</${kind}EvolvingConditionCollection></analysis>`;

const expected = (kind: string, id: string, subject = "", extra = "") =>
  `<forecastPositionAnalysis><${kind}PositionCollection gml:id="f${id}"${subject}><phenomenonTime>${TIME}</phenomenonTime><member><SIGMETPosition gml:id="${id}"><geometry/></SIGMETPosition></member>${extra}</${kind}PositionCollection></forecastPositionAnalysis>`;

/** The identifiers of the areas that are together: those observed, and those expected. */
const together = (document: IwxxmDocument, kind: "SIGMET" | "VolcanicAshSIGMET") =>
  only(document, kind).analysisCollection?.map(({ analysisAndForecastPositionAnalysis: both }) => [
    both.analysis?.SIGMETEvolvingConditionCollection?.member.map(
      (member) => member.SIGMETEvolvingCondition?.id,
    ),
    both.forecastPositionAnalysis?.SIGMETPositionCollection?.member.map((member) =>
      "SIGMETPosition" in member ? member.SIGMETPosition?.id : undefined,
    ),
  ]);

describe.each(ADAPTERS)("a SIGMET of 3.0, with %s", (_name, adapter) => {
  const read = (xml: string) => readAndTold(xml, adapter);

  it("has a single analysis and a single forecast together", () => {
    const { document, told } = read(
      sigmet("SIGMET", observed("SIGMET", "a", "", ["a", "b"]) + expected("SIGMET", "c")),
    );
    expect(together(document, "SIGMET")).toEqual([[["a", "b"], ["c"]]]);
    expect(told).toEqual([]);
  });

  it("does not guess which of several belong together", () => {
    const { document, told } = read(
      sigmet("SIGMET", observed("SIGMET", "a") + observed("SIGMET", "b") + expected("SIGMET", "c")),
    );
    expect(together(document, "SIGMET")).toEqual([
      [["a"], undefined],
      [["b"], undefined],
      [undefined, ["c"]],
    ]);
    expect(told).toEqual([]);
  });

  it("has what is about the same volcano together, and tells which it is when there are two", () => {
    const kind = "VolcanicAshSIGMET";
    const [one, two] = [' volcanoId="1"', ' volcanoId="2"'];
    const { document, told } = read(
      sigmet(
        kind,
        observed(kind, "a", one) +
          observed(kind, "b", two) +
          expected(kind, "c", two) +
          expected(kind, "d", one),
      ),
    );
    expect(together(document, kind)).toEqual([
      [["a"], ["d"]],
      [["b"], ["c"]],
    ]);
    expect(told).toHaveLength(4);
    expect(told.every((message) => message.endsWith("volcanoId: unknown attribute"))).toBe(true);
  });

  it("does not tell which volcano it is about when there is only one", () => {
    const kind = "VolcanicAshSIGMET";
    const subject = ' volcanoId="1"';
    const { told } = read(
      sigmet(kind, observed(kind, "a", subject) + expected(kind, "b", subject)),
    );
    expect(told).toEqual([]);
  });

  it("has the position of the cyclone in each area", () => {
    const kind = "TropicalCycloneSIGMET";
    const { document, told } = read(
      sigmet(
        kind,
        observed(kind, "a", "", ["a", "b"], position(27.1)) +
          expected(kind, "c", "", position(28.5)),
      ),
    );
    const both = only(document, kind).analysisCollection?.[0]?.analysisAndForecastPositionAnalysis;
    const now = both?.analysis?.SIGMETEvolvingConditionCollection?.member;
    const later = both?.forecastPositionAnalysis?.SIGMETPositionCollection?.member;
    expect(now?.map((member) => member.SIGMETEvolvingCondition?.tropicalCyclonePosition)).toEqual([
      { Point: expect.objectContaining({ id: "p27.1" }) },
      { href: "#p27.1" },
    ]);
    expect(later).toMatchObject([
      { SIGMETPosition: { tropicalCyclonePosition: { Point: { pos: { value: [28.5, -73.1] } } } } },
    ]);
    expect(told).toEqual([]);
  });
});
