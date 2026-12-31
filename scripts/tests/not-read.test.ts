import { describe, expect, it } from "vitest";

import { notRead } from "../check-live/not-read.ts";

/** What the parser says about a wind speed without a value, of the report at `index`. */
const noSpeed = (index = "") => ({
  reason: "emptyValue",
  path: `/response/data/AircraftReport${index}/wind_speed_kt`,
  message: "no value",
});

const calm = { raw_text: "ANZ994 3638S 17428E 1729 F135 00 000/00" };
const windy = { raw_text: "ANZ994 3638S 17428E 1729 F135 00 270/45" };

const nothing = { notes: [], problems: [] };

describe("notRead", () => {
  it("has nothing to say when all is read", () => {
    expect(notRead([], [calm])).toEqual(nothing);
  });

  it("notes a calm wind without a speed", () => {
    const expected = { notes: ["1 have a calm wind without a speed"], problems: [] };
    expect(notRead([noSpeed("[1]")], [windy, calm])).toEqual(expected);
    // The path has no index when there is only one report.
    expect(notRead([noSpeed()], [calm])).toEqual(expected);
  });

  it.each([
    ["another wind", noSpeed("[0]"), windy],
    ["a report without a text", noSpeed("[0]"), {}],
    ["a report that is not there", noSpeed("[7]"), calm],
    ["other digits around it", noSpeed("[0]"), { raw_text: "UA /OV 1000/00 /TP B738" }],
    ["a speed that is not a number", { ...noSpeed("[0]"), reason: "invalid" }, calm],
  ])("finds a problem in a missing speed with %s", (_name, told, report) => {
    expect(notRead([told], [report])).toEqual({
      notes: [],
      problems: ["1 times /response/data/AircraftReport/wind_speed_kt: no value"],
    });
  });

  it("finds a problem in another value that is missing", () => {
    const told = { ...noSpeed("[0]"), path: "/response/data/AircraftReport[0]/temp_c" };
    expect(notRead([told], [calm]).problems).toEqual([
      "1 times /response/data/AircraftReport/temp_c: no value",
    ]);
  });

  it("counts the same problem in several reports, and shows the first ones", () => {
    const told = [noSpeed("[0]"), noSpeed("[2]"), noSpeed("[1]")];
    expect(notRead(told, [windy, calm, windy])).toEqual({
      notes: ["1 have a calm wind without a speed"],
      problems: ["2 times /response/data/AircraftReport/wind_speed_kt: no value"],
    });
    const many = Array.from({ length: 12 }, (_, index) => ({ ...noSpeed(), path: `/a/b${index}` }));
    expect(notRead(many, []).problems).toHaveLength(10);
  });
});
