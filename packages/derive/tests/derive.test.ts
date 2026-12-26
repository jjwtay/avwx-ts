import { describe, expect, expectTypeOf, it } from "vitest";

import { ceilingFtAgl, type FlightCategory, flightCategory } from "../src/index.js";

const CLEAR = [{ cover: "CLR" }];
const broken = (baseFtAgl: number) => [{ cover: "BKN", baseFtAgl }];

describe("ceilingFtAgl", () => {
  it("is the lowest layer that covers more than half of the sky", () => {
    const clouds = [
      { cover: "FEW", baseFtAgl: 500 },
      { cover: "OVC", baseFtAgl: 4000 },
      { cover: "BKN", baseFtAgl: 1200 },
    ];
    expect(ceilingFtAgl({ clouds })).toBe(1200);
  });

  it("is the vertical visibility when the sky is hidden", () => {
    expect(ceilingFtAgl({ verticalVisibilityFt: 0 })).toBe(0);
    expect(ceilingFtAgl({ clouds: [{ cover: "OVX" }], verticalVisibilityFt: 200 })).toBe(200);
  });

  it("is undefined without one", () => {
    expect(ceilingFtAgl({ clouds: CLEAR })).toBeUndefined();
    expect(ceilingFtAgl({ clouds: [{ cover: "OVX" }] })).toBeUndefined();
    expect(ceilingFtAgl({})).toBeUndefined();
  });
});

describe("flightCategory", () => {
  it.each([
    [10, 3001, "VFR"],
    [5.01, 3001, "VFR"],
    [5, 3001, "MVFR"],
    [10, 3000, "MVFR"],
    [3, 1000, "MVFR"],
    [2.99, 1000, "IFR"],
    [3, 999, "IFR"],
    [1, 500, "IFR"],
    [0.99, 500, "LIFR"],
    [1, 499, "LIFR"],
  ] as const)("with %d miles and a ceiling of %d feet is %s", (visibilitySm, base, category) => {
    expect(flightCategory({ visibilitySm, clouds: broken(base) })).toBe(category);
  });

  it("goes by the visibility without a ceiling", () => {
    expect(flightCategory({ visibilitySm: 10, clouds: CLEAR })).toBe("VFR");
    expect(flightCategory({ visibilitySm: 2, clouds: CLEAR })).toBe("IFR");
  });

  it("is undefined when the visibility or the sky is not known, as with AWC", () => {
    expect(flightCategory({ clouds: broken(200) })).toBeUndefined();
    expect(flightCategory({ visibilitySm: 0.1 })).toBeUndefined();
    expect(flightCategory({ visibilitySm: 0.1, clouds: [] })).toBeUndefined();
    expect(flightCategory({ visibilitySm: 10, verticalVisibilityFt: 100 })).toBe("LIFR");
  });

  it("has a type for its result", () => {
    expectTypeOf(flightCategory({})).toEqualTypeOf<FlightCategory | undefined>();
    expectTypeOf<FlightCategory>().toEqualTypeOf<"VFR" | "MVFR" | "IFR" | "LIFR">();
  });
});
