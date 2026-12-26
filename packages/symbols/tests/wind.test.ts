import { describe, expect, it } from "vitest";

import { windBarb } from "../src/index.js";

const from = (windSpeedKt: number, windDirectionDeg = 0) =>
  windBarb({ windSpeedKt, windDirectionDeg });
const imageOf = (windSpeedKt: number): string | undefined =>
  from(windSpeedKt)?.svg.replace(/<title>.*<\/title>/, "");

describe("windBarb", () => {
  it("has another image for every five knots, and rounds to them", () => {
    const speeds = Array.from({ length: 30 }, (_, index) => index * 5);
    expect(new Set(speeds.map(imageOf)).size).toBe(30);
    expect(imageOf(13)).toBe(imageOf(15));
    expect(imageOf(12)).toBe(imageOf(10));
  });

  it("tells one or two knots from calm", () => {
    expect(imageOf(2)).not.toBe(imageOf(0));
    expect(from(0)?.label).toBe("Calm");
    expect(from(2, 40)?.label).toBe("Wind from 40° at 2 kt");
  });

  it("points to where the wind comes from", () => {
    expect(from(15, 270)?.svg).toContain("rotate(270 80 80)");
  });

  it("writes gusts", () => {
    const symbol = windBarb({ windDirectionDeg: 180, windSpeedKt: 20, windGustKt: 34 });
    expect(symbol?.svg).toContain(">G34</text>");
    expect(symbol?.label).toBe("Wind from 180° at 20 kt, gusts of 34 kt");
  });

  it("draws variable wind without a direction, and not as calm", () => {
    const variable = windBarb({ windIsVariable: true, windSpeedKt: 4 });
    expect(variable?.label).toBe("Variable wind at 4 kt");
    expect(variable?.svg).not.toContain("rotate(");
    expect(variable?.svg).toContain("stroke-dasharray");
    expect(from(0)?.svg).not.toContain("stroke-dasharray");
  });

  it("has its barbs on the other side south of the equator", () => {
    const south = windBarb({ windDirectionDeg: 0, windSpeedKt: 10 }, { isSouthern: true });
    expect(south?.svg).not.toBe(from(10)?.svg);
    expect(south?.key).not.toBe(from(10)?.key);
  });

  it("gives nothing without a speed, or a direction", () => {
    expect(windBarb({})).toBeUndefined();
    expect(windBarb({ windSpeedKt: 10 })).toBeUndefined();
    expect(windBarb({ windDirectionDeg: 10 })).toBeUndefined();
  });
});
