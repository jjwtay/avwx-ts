import { buildGairmets, parseGairmets } from "@avwx-ts/awc-parser/gairmet";
import { buildMetars, parseMetars } from "@avwx-ts/awc-parser/metar";
import { buildPireps, parsePireps } from "@avwx-ts/awc-parser/pirep";
import { buildSigmets, parseSigmets } from "@avwx-ts/awc-parser/sigmet";
import { buildStations, parseStations } from "@avwx-ts/awc-parser/station";
import { buildTafs, parseTafs } from "@avwx-ts/awc-parser/taf";
import type { Response as MetarResponse } from "@avwx-ts/awc/metar";
import type { XmlAdapter, XmlReadReport } from "@xmlez/adapter";
import { describe, expect, expectTypeOf, it } from "vitest";

import type { ParseOptions } from "../src/index.js";
import { ADAPTERS } from "./helpers/adapters.js";
import { fixture } from "./helpers/fixture.js";

type Parse<T> = (xml: string, adapter: XmlAdapter, options?: ParseOptions) => T;
type Build<T> = (response: T, adapter: XmlAdapter) => string;

/** What `xml` is read as, after writing it and reading it again without a report. */
function readTwice<T>(xml: string, adapter: XmlAdapter, parse: Parse<T>, build: Build<T>): T {
  const reports: XmlReadReport[] = [];
  const onReport = (report: XmlReadReport): void => void reports.push(report);
  const first = parse(xml, adapter, { onReport });
  expect(parse(build(first, adapter), adapter, { onReport })).toEqual(first);
  expect(reports).toEqual([]);
  return first;
}

describe.each(ADAPTERS)("with %s", (_name, adapter) => {
  it("METARs are read and written", () => {
    const response = readTwice(fixture("metar"), adapter, parseMetars, buildMetars);
    expectTypeOf(response).toEqualTypeOf<MetarResponse>();
    expect(response.data.num_results).toBe(4);
    const kennedy = response.data.METAR?.find((metar) => metar.station_id === "KJFK");
    expect(kennedy).toMatchObject({ latitude: 40.6392, longitude: -73.7639, metar_type: "METAR" });
    expect(kennedy?.raw_text).toMatch(/^METAR KJFK /);
  });

  it("TAFs are read and written, with their periods", () => {
    const { data } = readTwice(fixture("taf"), adapter, parseTafs, buildTafs);
    expect(data.TAF).toHaveLength(2);
    expect(data.TAF?.every(({ forecast = [] }) => forecast.length > 1)).toBe(true);
  });

  it("PIREPs are read and written, also without wx_string", () => {
    const { data } = readTwice(fixture("pirep"), adapter, parsePireps, buildPireps);
    expect(data.AircraftReport).toHaveLength(7);
    expect(data.AircraftReport?.some((report) => report.wx_string === undefined)).toBe(true);
  });

  it("SIGMETs are read and written, with their areas", () => {
    const { data } = readTwice(fixture("sigmet"), adapter, parseSigmets, buildSigmets);
    expect(data.SIGMET).toHaveLength(8);
    expect(data.SIGMET?.every(({ hazard }) => hazard?.type === "ICE")).toBe(true);
    expect(data.SIGMET?.[0]?.area?.point.length).toBeGreaterThan(2);
  });

  it("G-AIRMETs are read and written, with altitudes as AWC writes them", () => {
    const areas = readTwice(fixture("gairmet-ifr"), adapter, parseGairmets, buildGairmets);
    expect(areas.data.GAIRMET).toHaveLength(4);
    expect(areas.data.GAIRMET?.[0]).toMatchObject({ product: "SIERRA", geometry_type: "AREA" });
    const lines = readTwice(fixture("gairmet-fzl"), adapter, parseGairmets, buildGairmets);
    expect(lines.data.GAIRMET).toHaveLength(15);
  });

  it("stations are read and written, also one without a longitude", () => {
    const { data } = readTwice(fixture("station"), adapter, parseStations, buildStations);
    const tarbes = data.Station?.find((station) => station.station_id === "LFBT");
    expect(tarbes).toMatchObject({ icao_id: "LFBT", latitude: 43.189 });
    expect(tarbes?.longitude).toBeUndefined();
    expect(tarbes?.site_type?.TAF).toBeDefined();
  });
});
