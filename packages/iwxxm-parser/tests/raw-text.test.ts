import type { IwxxmDocument } from "@avwx-ts/iwxxm";
import { parseIwxxm } from "@avwx-ts/iwxxm-parser";
import { describe, expect, expectTypeOf, it } from "vitest";

import { ADAPTERS } from "./helpers/adapters.js";
import { fixture } from "./helpers/fixture.js";

const KJFK =
  "METAR KJFK 262251Z 23014KT 10SM FEW120 SCT200 BKN250 07/M03 A3033 RMK AO2 SLP271 T00721028 $";
const SAEZ = "METAR SAEZ 262300Z 23006KT CAVOK 25/11 Q1011 NOSIG";

const textsOf = ({ reports }: IwxxmDocument) => reports.map(({ rawText }) => rawText);

describe.each(ADAPTERS)("the raw text that AWC writes in a comment, with %s", (_name, adapter) => {
  const read = (xml: string) => textsOf(parseIwxxm(xml, adapter));

  it("is with its report", () => {
    expect(read(fixture("metars"))).toEqual([KJFK, SAEZ]);
    expectTypeOf(textsOf).returns.toEqualTypeOf<(string | undefined)[]>();
  });

  it.each(["metar", "metar-problems", "tafs", "sigmets", "us-sigmets"])(
    "is there for every report of %s",
    (name) => {
      const texts = read(fixture(name));
      expect(texts.length).toBeGreaterThan(0);
      expect(texts.filter((text) => !/\b(?:METAR|SPECI|TAF|SIGMET)\b/.test(text ?? ""))).toEqual(
        [],
      );
    },
  );

  it("keeps the lines of a SIGMET", () => {
    expect(read(fixture("sigmets"))[1]).toMatch(/^WSIE31 EIDB 261944\nEISN SIGMET 02 .*\n[^]*NC=$/);
  });

  it("is there without repairs too", () => {
    expect(textsOf(parseIwxxm(fixture("metars"), adapter, { repairs: false }))).toEqual([
      KJFK,
      SAEZ,
    ]);
  });

  it("is not a property of a report without it", () => {
    const [first, second] = parseIwxxm(
      fixture("metars").replace(`<!--TAC: ${KJFK}-->`, "<!-- Another comment -->"),
      adapter,
    ).reports;
    expect(first).not.toHaveProperty("rawText");
    expect(second?.rawText).toBe(SAEZ);
  });

  it("is not taken from a comment that is somewhere else", () => {
    const xml = fixture("metar")
      .replace(/<!--TAC: [^]*?-->/, "")
      .replace("</iwxxm:issueTime>", "</iwxxm:issueTime><!--TAC: METAR XXXX-->");
    expect(read(xml)).toEqual([undefined]);
  });

  it("is not confused by a comment or a section that has the tag of a report", () => {
    const tag = `<iwxxm:METAR a="b"><!--TAC: METAR XXXX`;
    const xml = fixture("metars")
      .replace("<iwxxm:issueTime>", `<!-- ${tag.replace("<!--", "")} --><iwxxm:issueTime>`)
      .replace("<iwxxm:issueTime>", `<![CDATA[${tag}-->]]><iwxxm:issueTime>`);
    expect(read(xml)).toEqual([KJFK, SAEZ]);
  });

  it("is left out when a report is not read, since it could be that of another", () => {
    const [first = "", ...others] = fixture("metars").split("</iwxxm:METAR>");
    const broken = first.replace(/<iwxxm:issueTime>[^]*<\/iwxxm:issueTime>/, "");
    const { reports } = parseIwxxm([broken, ...others].join("</iwxxm:METAR>"), adapter);
    expect(reports).toHaveLength(1);
    expect(reports[0]).not.toHaveProperty("rawText");
  });
});
