import { describe, expect, it } from "vitest";

import { gairmetStyle, sigmetStyle } from "../src/index.js";

describe("sigmetStyle", () => {
  it("gives plain data for an area", () => {
    const style = sigmetStyle({
      hazard: "TURB",
      qualifier: "SEV",
      baseFtMsl: 25000,
      topFtMsl: 39000,
      movementDirection: "NE",
      movementSpeedKt: 20,
      change: "WKN",
    });
    expect(style).toEqual({
      color: "#c2410c",
      width: 3,
      dashes: [],
      fillOpacity: 0.2,
      text: "SEV TURB\n250-390",
      label: "SIGMET, severe turbulence, 25,000 to 39,000 ft, moving NE at 20 kt, weakening",
    });
    expect(JSON.parse(JSON.stringify(style))).toEqual(style);
  });

  it.each([
    [
      { hazard: "TS", qualifier: "EMBD", topFtMsl: 45000 },
      "EMBD TS\nTOP 450",
      "embedded thunderstorms, up to 45,000 ft",
    ],
    [{ hazard: "TS", qualifier: "FRQ" }, "FRQ TS", "frequent thunderstorms"],
    [{ hazard: "TS" }, "TS", "thunderstorms"],
    [{ hazard: "TURB", qualifier: "OCNL SEV" }, "OCNL SEV TURB", "occasional severe turbulence"],
    [
      { hazard: "ICE", qualifier: "SEV", baseFtMsl: 0, topFtMsl: 1500 },
      "SEV ICE\nSFC-015",
      "severe icing, surface to 1,500 ft",
    ],
    [
      { hazard: "MTW", qualifier: "SEV", baseFtMsl: 24000 },
      "SEV MTW\nABV 240",
      "severe mountain waves, above 24,000 ft",
    ],
    [
      { hazard: "VA", qualifier: "ERUPTION MT SANGAY" },
      "VA\nERUPTION MT SANGAY",
      "volcanic ash, ERUPTION MT SANGAY",
    ],
    [{ hazard: "TC", qualifier: "ALMA" }, "TC\nALMA", "tropical cyclone, ALMA"],
    [{ hazard: "RDOACT CLD" }, "RDOACT CLD", "radioactive cloud"],
  ])("writes %o", (sigmet, text, label) => {
    expect(sigmetStyle(sigmet)).toMatchObject({ text, label: `SIGMET, ${label}` });
  });

  it("reads convective SIGMETs, which have degrees", () => {
    const area = { topFtMsl: 32000, movementDirection: "60", movementSpeedKt: 40 };
    expect(sigmetStyle({ hazard: "CONV", ...area })).toMatchObject({
      color: sigmetStyle({ hazard: "TS" }).color,
      text: "CONV\nTOP 320",
      label: "SIGMET, convective, up to 32,000 ft, moving toward 60° at 40 kt",
    });
    expect(sigmetStyle({ hazard: "CONVECTIVE" }).text).toBe("CONV");
  });

  it("tells one that stays from one whose movement is not known", () => {
    expect(sigmetStyle({ hazard: "TS", movementSpeedKt: 0 }).label).toBe(
      "SIGMET, thunderstorms, stationary",
    );
    expect(sigmetStyle({ hazard: "TS", movementSpeedKt: 5, change: "NC" }).label).toBe(
      "SIGMET, thunderstorms, moving at 5 kt, no change",
    );
  });

  it("does not hide a hazard that is not known", () => {
    expect(sigmetStyle({ hazard: "FROGS", qualifier: "HVY" })).toMatchObject({
      color: "#525252",
      text: "HVY FROGS",
      label: "SIGMET, unknown hazard, HVY FROGS",
    });
    expect(sigmetStyle({})).toMatchObject({ text: "?", label: "SIGMET, unknown hazard" });
    expect(sigmetStyle({ hazard: "constructor" }).label).toContain("unknown hazard");
  });
});

describe("gairmetStyle", () => {
  it.each([
    [
      { hazard: "TURB-HI", severity: "MOD", baseFtMsl: 27000, topFtMsl: 41000 },
      "MOD TURB\n270-410",
      "moderate turbulence, 27,000 to 41,000 ft",
    ],
    [
      { hazard: "TURB-LO", severity: "MOD", baseFtMsl: "SFC", topFtMsl: 12000 },
      "MOD TURB\nSFC-120",
      "moderate turbulence, surface to 12,000 ft",
    ],
    [
      {
        hazard: "ICE",
        severity: "MOD",
        baseFtMsl: "FZL",
        topFtMsl: 16000,
        freezingLevelBaseFtMsl: "SFC",
        freezingLevelTopFtMsl: 6000,
      },
      "MOD ICE\nFZL-160",
      "moderate icing, freezing level (surface to 6,000 ft) to 16,000 ft",
    ],
    [
      { hazard: "IFR", dueTo: "CIG BLW 010 VIS BLW 3SM BR" },
      "IFR",
      "low ceiling or visibility, CIG BLW 010 VIS BLW 3SM BR",
    ],
    [{ hazard: "MT_OBSC" }, "MTN OBSC", "mountains hidden"],
    [{ hazard: "SFC_WND" }, "SFC WND", "strong surface wind"],
    [{ hazard: "LLWS" }, "LLWS", "low-level wind shear"],
    [
      { hazard: "M_FZLVL", baseFtMsl: "SFC", topFtMsl: 8000 },
      "FZLVL\nSFC-080",
      "several freezing levels, surface to 8,000 ft",
    ],
  ] as const)("writes %o", (gairmet, text, label) => {
    expect(gairmetStyle(gairmet)).toMatchObject({ text, label: `G-AIRMET, ${label}` });
  });

  it("draws a freezing level as a line without a filling", () => {
    expect(gairmetStyle({ hazard: "FZLVL", levelFtMsl: 8000 })).toMatchObject({
      fillOpacity: 0,
      text: "080",
      label: "G-AIRMET, freezing level, 8,000 ft",
    });
    expect(gairmetStyle({ hazard: "FZLVL", levelFtMsl: "SFC" })).toMatchObject({
      text: "SFC",
      label: "G-AIRMET, freezing level, surface",
    });
  });

  it("has the color of the same hazard in a SIGMET, but thinner, dashed and lighter", () => {
    const [sigmet, gairmet] = [sigmetStyle({ hazard: "ICE" }), gairmetStyle({ hazard: "ICE" })];
    expect(gairmet.color).toBe(sigmet.color);
    expect(gairmet.width).toBeLessThan(sigmet.width);
    expect(gairmet.fillOpacity).toBeLessThan(sigmet.fillOpacity);
    expect(gairmet.dashes).not.toEqual([]);
  });

  it("can have other colors, by the kind of the hazard", () => {
    const colors = { turbulence: "teal" };
    expect(gairmetStyle({ hazard: "TURB-HI" }, { colors }).color).toBe("teal");
    expect(sigmetStyle({ hazard: "MTW" }, { colors }).color).toBe("teal");
    expect(sigmetStyle({ hazard: "ICE" }, { colors }).color).not.toBe("teal");
  });
});
