import { describe, expect, expectTypeOf, it } from "vitest";

import { type RunwayWind, runwayWind, type SurfaceWind } from "../src/index.js";

const from = (windDirectionDeg: number, windSpeedKt = 20): SurfaceWind => ({
  windDirectionDeg,
  windSpeedKt,
});

describe("runwayWind", () => {
  it.each([
    ["ahead", 280, 280, 20, 0],
    ["behind", 100, 280, -20, 0],
    ["the right", 10, 280, 0, 20],
    ["the left", 190, 280, 0, -20],
    ["ahead and the right", 310, 280, 17.3, 10],
    ["ahead and the left, over north", 340, 10, 17.3, -10],
    ["ahead, with north as 360", 360, 0, 20, 0],
  ])("with wind from %s", (_, wind, headingTrueDeg, headwindKt, crosswindKt) => {
    expect(runwayWind(from(wind), { headingTrueDeg })).toEqual({ headwindKt, crosswindKt });
  });

  it("has the gusts too, when there are some", () => {
    expect(runwayWind({ ...from(310), windGustKt: 30 }, { headingTrueDeg: 280 })).toEqual({
      headwindKt: 17.3,
      crosswindKt: 10,
      headwindGustKt: 26,
      crosswindGustKt: 15,
    });
  });

  it("is zero without wind, whatever its direction", () => {
    const calm = { headwindKt: 0, crosswindKt: 0 };
    expect(runwayWind(from(0, 0), { headingTrueDeg: 190 })).toEqual(calm);
    expect(runwayWind({ windSpeedKt: 0 }, { headingTrueDeg: 190 })).toEqual(calm);
    expect(runwayWind({ windSpeedKt: 0, windIsVariable: true }, { headingTrueDeg: 1 })).toEqual(
      calm,
    );
  });

  it("is undefined for variable wind, also when a direction is given", () => {
    const wind = { windSpeedKt: 5, windIsVariable: true };
    expect(runwayWind(wind, { headingTrueDeg: 280 })).toBeUndefined();
    expect(runwayWind({ ...wind, windDirectionDeg: 0 }, { headingTrueDeg: 280 })).toBeUndefined();
  });

  it("is undefined when the speed or the direction is not known", () => {
    expect(runwayWind({ windDirectionDeg: 280 }, { headingTrueDeg: 280 })).toBeUndefined();
    expect(runwayWind({ windSpeedKt: 5 }, { headingTrueDeg: 280 })).toBeUndefined();
    expect(runwayWind({ windSpeedKt: 0, windGustKt: 15 }, { headingTrueDeg: 280 })).toBeUndefined();
  });

  it("has a type for its result", () => {
    expectTypeOf(runwayWind({}, { headingTrueDeg: 0 })).toEqualTypeOf<RunwayWind | undefined>();
    expectTypeOf<RunwayWind["headwindKt"]>().toEqualTypeOf<number>();
    expectTypeOf<RunwayWind["crosswindGustKt"]>().toEqualTypeOf<number | undefined>();
  });
});
