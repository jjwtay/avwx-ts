import { describe, expect, it } from "vitest";

import { leftOut } from "../check-live/left-out.ts";

const times = (count: number, message: string) =>
  Array.from({ length: count }, (_, index) => ({ path: `data.TAF[${index}]`, message }));

const hail = "has weather that is not in its text, GR";

describe("leftOut", () => {
  it("has nothing to say when nothing is left out", () => {
    expect(leftOut([], 1000)).toEqual({ notes: [], problems: [] });
  });

  it("notes what is expected, with the codes of the weather", () => {
    const sand = "has weather that is not in its text, SA";
    const reports = [...times(9, "has no position"), ...times(5, hail), ...times(1, sand)];
    expect(leftOut(reports, 1000)).toEqual({
      notes: ["9 have no position", "6 have weather that is not in their text: GR, SA"],
      problems: [],
    });
  });

  it("finds a problem when there is too much of it", () => {
    expect(leftOut(times(101, "has no position"), 1000).problems).toEqual(["101 have no position"]);
    expect(leftOut(times(11, hail), 1000).problems).toEqual([
      "11 have weather that is not in their text: GR",
    ]);
  });

  it("finds a problem in all else, and shows the first ones", () => {
    const { notes, problems } = leftOut(times(12, "has an unknown altitude"), 1000);
    expect(notes).toEqual([]);
    expect(problems).toHaveLength(10);
    expect(problems[0]).toBe("data.TAF[0] has an unknown altitude");
  });
});
