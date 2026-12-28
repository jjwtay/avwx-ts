import { describe, expect, expectTypeOf, it } from "vitest";

import { relativeHumidityPct } from "../src/index.js";

describe("relativeHumidityPct", () => {
  it.each([
    [30, 25, 74.6],
    [20, 10, 52.5],
    [0, 0, 100],
    [-10, -15, 66.8],
  ])("at %d degrees with a dew point of %d is %d", (temperatureC, dewpointC, humidity) => {
    expect(relativeHumidityPct({ temperatureC, dewpointC })).toBe(humidity);
  });

  it("is never more than 100", () => {
    expect(relativeHumidityPct({ temperatureC: 10, dewpointC: 11 })).toBe(100);
  });

  it("is undefined when one of them is not known", () => {
    expect(relativeHumidityPct({ temperatureC: 10 })).toBeUndefined();
    expect(relativeHumidityPct({ dewpointC: 10 })).toBeUndefined();
    expectTypeOf(relativeHumidityPct({})).toEqualTypeOf<number | undefined>();
  });
});
