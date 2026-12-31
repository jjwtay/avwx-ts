import type { IwxxmDocument } from "@avwx-ts/iwxxm";
import { parseIwxxm } from "@avwx-ts/iwxxm-parser";
import {
  buildVolcanicAshSIGMET,
  convertingAdapter,
  parseMETAR,
  parseVolcanicAshAdvisory,
} from "@avwx-ts/iwxxm-parser/elements";
import { XmlDataError } from "@xmlez/adapter";
import { describe, expect, expectTypeOf, it } from "vitest";

import { ADAPTERS } from "./helpers/adapters.js";
import { fixture } from "./helpers/fixture.js";
import { ashAdvisory, bulletin, only, readAndTold, TIME } from "./helpers/older-reports.js";

const OLDER = ["3.0", "2021-2", "2023-1"] as const;

describe.each(ADAPTERS)("a report of an older version, with %s", (_name, adapter) => {
  const read = (xml: string) => readAndTold(xml, adapter);

  it.each(OLDER)("is read as 2025-2 when it is of %s, and says so", (version) => {
    const { document, told } = read(
      ashAdvisory(version, "<advisoryNumber>2026/1</advisoryNumber>"),
    );
    const advisory = only(document, "VolcanicAshAdvisory");
    expect(advisory.advisoryNumber).toMatchObject({ value: "2026/1" });
    expect(advisory.convertedFrom).toBe(version);
    expect(told).toEqual([]);
  });

  it("is read in a bulletin, next to others", () => {
    const { document, told } = read(
      bulletin(
        ashAdvisory("3.0", "", "a"),
        ashAdvisory("2025-2", "", "b"),
        ashAdvisory("2023-1", "", "c"),
      ),
    );
    expect(document.reports.map(({ id, convertedFrom }) => [id, convertedFrom])).toEqual([
      ["a", "3.0"],
      ["b", undefined],
      ["c", "2023-1"],
    ]);
    expect(told).toEqual([]);
  });

  it("does not need an identifier to say its version, when all are of the same", () => {
    const xml = bulletin(ashAdvisory("3.0", ""), ashAdvisory("3.0", "")).replaceAll(
      ' gml:id="r"',
      "",
    );
    expect(read(xml).document.reports.map(({ convertedFrom }) => convertedFrom)).toEqual([
      "3.0",
      "3.0",
    ]);
  });

  it("is read when the bulletin declares its namespace, and when it is in the bulletin itself", () => {
    const inside = ashAdvisory("3.0", "")
      .replace(/ xmlns="[^"]*"/, "")
      .replaceAll(/<(\/?)(?=[a-zA-Z]+[ >/])/g, "<$1x:");
    const xml = bulletin().replace(
      ">",
      ` xmlns:x="http://icao.int/iwxxm/3.0">${inside.replaceAll("x:gml:", "gml:")}`,
    );
    const { document, told } = read(xml);
    expect(only(document, "VolcanicAshAdvisory").convertedFrom).toBe("3.0");
    expect(told).toEqual([]);
  });

  it("is not read with olderVersions: false", () => {
    const xml = ashAdvisory("3.0", "");
    const options = { olderVersions: false };
    expect(() => parseIwxxm(xml, adapter, options)).toThrow(/2025-2.*3\.0/);
    expect(parseIwxxm(bulletin(xml), adapter, options).reports).toEqual([]);
    expect(() => parseIwxxm(bulletin(xml), adapter, { ...options, errors: "throw" })).toThrow(
      XmlDataError,
    );
  });

  it("is not read when it is of 2.1, which is too different", () => {
    expect(() => read(ashAdvisory("2.1", ""))).toThrow(/2025-2.*2\.1/);
  });

  it("does not change a report of 2025-2", () => {
    const { document } = read(ashAdvisory("2025-2", ""));
    expect(only(document, "VolcanicAshAdvisory")).not.toHaveProperty("convertedFrom");
  });

  it("does not convert what only looks older in a report of 2025-2", () => {
    const xml = bulletin(
      ashAdvisory("2025-2", '<summitElevation uom="M">3562</summitElevation>'),
      ashAdvisory("3.0", ""),
    );
    const { document, told } = read(xml);
    expect(document.reports[0]).not.toHaveProperty("sourceElevationAMSL");
    expect(told).toEqual([
      expect.stringMatching(/meteorologicalInformation\[0\].*summitElevation: unknown element$/),
    ]);
  });

  it("keeps its version when another could not be read", () => {
    const unreadable = ashAdvisory("2025-2", "", "a").replace(
      "<issuingVolcanicAshAdvisoryCentre/>",
      "",
    );
    const { document } = read(
      bulletin(unreadable, ashAdvisory("3.0", "", "b"), ashAdvisory("2025-2", "", "c")),
    );
    expect(document.reports.map(({ id, convertedFrom }) => [id, convertedFrom])).toEqual([
      ["b", "3.0"],
      ["c", undefined],
    ]);
  });

  it("is not repaired as if the Aviation Weather Center had sent it, which only sends 2025-2", () => {
    const xml = fixture("metar");
    const older = parseIwxxm(xml.replaceAll("iwxxm/2025-2", "iwxxm/2023-1"), adapter);
    const [unrepaired] = parseIwxxm(xml, adapter, { repairs: false }).reports;
    expect(older.reports).toEqual([{ ...unrepaired, convertedFrom: "2023-1" }]);
    expect(parseIwxxm(xml, adapter).reports).not.toEqual([unrepaired]);
  });

  describe("on volcanic ash", () => {
    it("has the elevation and that ash is identifiable as 2025-2 has them", () => {
      const { document, told } = read(
        ashAdvisory(
          "3.0",
          `<summitElevation uom="M">3562</summitElevation><observation><VolcanicAshObservedOrEstimatedConditions gml:id="o" status="IDENTIFIABLE" isEstimated="false"><phenomenonTime>${TIME}</phenomenonTime></VolcanicAshObservedOrEstimatedConditions></observation>`,
        ),
      );
      const advisory = only(document, "VolcanicAshAdvisory");
      expect(advisory.sourceElevationAMSL).toMatchObject({ uom: "M", value: 3562 });
      expect(advisory.observation?.VolcanicAshObservedOrEstimatedConditions?.status).toBe(
        "PROVIDED",
      );
      expect(told).toEqual([]);
    });

    it("tells of the color code, which 2025-2 does not have", () => {
      expect(read(ashAdvisory("3.0", "<colourCode>RED</colourCode>")).told).toEqual([
        "/VolcanicAshAdvisory/colourCode: unknown element",
      ]);
    });
  });

  it("is written as 2025-2, and read again", () => {
    const { document } = read(fixture("older-ash-sigmet"));
    const { convertedFrom, ...sigmetOf2025 } = only(document, "VolcanicAshSIGMET");
    const xml = buildVolcanicAshSIGMET(sigmetOf2025, adapter);
    expect(convertedFrom).toBe("3.0");
    expect(xml).toContain("http://icao.int/iwxxm/2025-2");
    expect(xml).not.toContain("http://icao.int/iwxxm/3.0");
    expect(parseIwxxm(xml, adapter, { errors: "throw" }).reports).toEqual([sigmetOf2025]);
    expect(buildVolcanicAshSIGMET(only(document, "VolcanicAshSIGMET"), adapter)).toBe(xml);
  });

  it.each([
    ["older-ash-advisory", "VolcanicAshAdvisory", "3.0"],
    ["older-ash-sigmet", "VolcanicAshSIGMET", "3.0"],
    ["older-sigmet", "SIGMET", "3.0"],
  ] as const)("of the United States is read in full: %s", (name, kind, version) => {
    const { document, told } = read(fixture(name));
    expect(only(document, kind).convertedFrom).toBe(version);
    expect(told).toEqual([]);
  });
});

describe("convertingAdapter", () => {
  const [, adapter] = ADAPTERS[1]!;

  it("converts for the functions of the elements", () => {
    const xml = ashAdvisory("2023-1", '<summitElevation uom="M">10</summitElevation>');
    expect(() => parseVolcanicAshAdvisory(xml, adapter)).toThrow(XmlDataError);
    expect(
      parseVolcanicAshAdvisory(xml, convertingAdapter(adapter)).sourceElevationAMSL,
    ).toMatchObject({ value: 10 });
  });

  it("gives the document as it is when there is nothing older in it", () => {
    const document = adapter.parse(fixture("metar"));
    const parsing = { ...adapter, parse: () => document };
    expect(convertingAdapter(parsing).parse(fixture("metar"))).toBe(document);
    expect(parseMETAR(fixture("metar"), convertingAdapter(adapter))).toEqual(
      parseMETAR(fixture("metar"), adapter),
    );
  });
});

describe("the type of a document", () => {
  it("has the versions that a report can be converted from", () => {
    expectTypeOf<IwxxmDocument["reports"][number]["convertedFrom"]>().toEqualTypeOf<
      "3.0" | "2021-2" | "2023-1" | undefined
    >();
  });
});
