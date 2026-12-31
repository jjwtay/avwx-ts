import { parseIwxxm } from "@avwx-ts/iwxxm-parser";
import { XmlDataError, type XmlReadReport } from "@xmlez/adapter";
import { describe, expect, it } from "vitest";

import { ADAPTERS } from "./helpers/adapters.js";

const CURRENT = "http://icao.int/iwxxm/2025-2";
const OLD = "http://icao.int/iwxxm/3.0";

const TIME = `<issueTime><gml:TimeInstant gml:id="i"><gml:timePosition>2026-01-01T00:00:00Z</gml:timePosition></gml:TimeInstant></issueTime>`;

/** An advisory whose namespace is its own. */
const advisory = (namespace: string) =>
  `<TropicalCycloneAdvisory xmlns="${namespace}" gml:id="r" reportStatus="NORMAL" permissibleUsage="OPERATIONAL">${TIME}<issuingTropicalCycloneAdvisoryCentre/><remarks/></TropicalCycloneAdvisory>`;

const inside = (report: string) =>
  `<c:meteorologicalInformation>${report}</c:meteorologicalInformation>`;

const bulletin = (content: string, namespaces = "") =>
  `<c:MeteorologicalBulletin xmlns:c="http://def.wmo.int/collect/2014" xmlns:gml="http://www.opengis.net/gml/3.2" ${namespaces} gml:id="b">${content}<c:bulletinIdentifier>x</c:bulletinIdentifier></c:MeteorologicalBulletin>`;

const at = (index: number) => `/MeteorologicalBulletin/meteorologicalInformation[${index}]`;

const messageFor = (name: string) => `expected a report of <${CURRENT}>, got <{${OLD}}${name}>`;

describe.each(ADAPTERS)("a report of another version in a bulletin, with %s", (_name, adapter) => {
  /** The kinds of the reports in `xml`, and what is told. */
  function read(xml: string, repairs = true) {
    const told: XmlReadReport[] = [];
    const { reports } = parseIwxxm(xml, adapter, {
      repairs,
      onReport: (report) => told.push(report),
    });
    return {
      kinds: reports.map(({ kind }) => kind),
      told: told.map(({ path, message }) => ({ path, message })),
      errors: told.map(({ error }) => error?.message),
    };
  }

  it.each([true, false])("is told with both versions, with repairs %s", (repairs) => {
    const { kinds, told, errors } = read(bulletin(inside(advisory(OLD))), repairs);
    const message = messageFor("TropicalCycloneAdvisory");
    expect(kinds).toEqual([]);
    expect(told).toEqual([{ path: at(0), message }]);
    expect(errors).toEqual([`${at(0)}: ${message}`]);
  });

  it("is told when the bulletin has the prefix", () => {
    const xml = bulletin(inside(`<x:METAR gml:id="r"/>`), `xmlns:x="${OLD}"`);
    expect(read(xml).told).toEqual([{ path: at(0), message: messageFor("METAR") }]);
  });

  it("is told when it is in the bulletin itself, as AWC writes TAFs", () => {
    const xml = bulletin(`<x:TAF gml:id="r"/><x:TAF gml:id="s"/>`, `xmlns:x="${OLD}"`);
    expect(read(xml).told).toEqual([
      { path: at(0), message: messageFor("TAF") },
      { path: at(1), message: messageFor("TAF") },
    ]);
  });

  it("does not keep the others from being read", () => {
    const { kinds, told } = read(
      bulletin(inside(advisory(CURRENT)) + inside(advisory(OLD)) + inside(advisory(CURRENT))),
    );
    expect(kinds).toEqual(["TropicalCycloneAdvisory", "TropicalCycloneAdvisory"]);
    expect(told).toEqual([{ path: at(1), message: messageFor("TropicalCycloneAdvisory") }]);
  });

  it("throws when errors do", () => {
    const xml = bulletin(inside(advisory(OLD)));
    expect(() => parseIwxxm(xml, adapter, { errors: "throw" })).toThrow(
      new XmlDataError(at(0), messageFor("TropicalCycloneAdvisory")),
    );
  });

  it("leaves the message for something else as it was", () => {
    expect(read(bulletin(inside(""), `xmlns:x="${OLD}"`)).told).toEqual([
      { path: at(0), message: "missing required value" },
    ]);
  });
});
