import { AwcError, type ParseOptions } from "@avwx-ts/awc-parser";
import { parseMetars } from "@avwx-ts/awc-parser/metar";
import { XmlDataError, type XmlReadReport } from "@xmlez/adapter";
import { describe, expect, it } from "vitest";

import { ADAPTERS } from "./helpers/adapters.js";

/** A response with `data` in it. */
const responseWith = (data: string): string =>
  `<response version="2.0"><request_index>1</request_index><data_source name="metar"/><request type="retrieve"/><errors/><warnings/><time_taken_ms>0</time_taken_ms><data num_results="1">${data}</data></response>`;

const errorWith = (errors: string): string =>
  `<?xml version="1.0" encoding="UTF-8"?>\n<response version="4.41">\n  <errors>\n    ${errors}\n  </errors>\n  <warnings/>\n</response>`;

describe.each(ADAPTERS)("with %s", (_name, adapter) => {
  it("leaves out what it cannot read, and reports it", () => {
    const xml = responseWith(
      "<METAR><station_id>KJFK</station_id><temp_c>warm</temp_c><extra>1</extra></METAR>",
    );
    const reports: XmlReadReport[] = [];
    const options: ParseOptions = { onReport: (report) => reports.push(report) };
    const { data } = parseMetars(xml, adapter, options);
    expect(data.METAR).toEqual([{ kind: "METAR", station_id: "KJFK" }]);
    expect(reports.map(({ name }) => name).toSorted()).toEqual(["extra", "temp_c"]);
    expect(parseMetars(xml, adapter).data).toEqual(data);
  });

  it("takes an empty number as one that is not there", () => {
    const xml = responseWith("<METAR><station_id>KJFK</station_id><temp_c/></METAR>");
    expect(parseMetars(xml, adapter).data.METAR).toEqual([{ kind: "METAR", station_id: "KJFK" }]);
  });

  it("throws at the first error when asked to", () => {
    const xml = responseWith("<METAR><temp_c>warm</temp_c></METAR>");
    expect(() => parseMetars(xml, adapter, { errors: "throw" })).toThrow(XmlDataError);
  });

  it("throws what AWC says when it answers with an error", () => {
    const xml = errorWith("<error>Must specify station IDs</error>");
    expect(() => parseMetars(xml, adapter)).toThrow(AwcError);
    expect(() => parseMetars(xml, adapter)).toThrow("Must specify station IDs");
    const both = errorWith("<error>One</error><error>Two &amp; three</error>");
    expect(() => parseMetars(both, adapter)).toThrow(
      expect.objectContaining({ errors: ["One", "Two & three"] }),
    );
    expect(() => parseMetars(errorWith(""), adapter)).toThrow(AwcError);
  });

  it("throws for another document", () => {
    expect(() => parseMetars("<html><body/></html>", adapter)).toThrow(XmlDataError);
  });
});
