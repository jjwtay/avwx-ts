import type { METAR } from "@avwx-ts/awc/metar";
import type { TAF } from "@avwx-ts/awc/taf";
import { metarsToGeoJson, tafsToGeoJson } from "@avwx-ts/geojson/awc";
import { describe, expect, it } from "vitest";

import { collecting, RESPONSE } from "./helpers.js";

const PLACE = { latitude: 1, longitude: 1 } as const;

const metars = (...METAR: readonly METAR[]) =>
  ({ ...RESPONSE, data: { kind: "data", METAR } }) as const;
const tafs = (...TAF: readonly TAF[]) => ({ ...RESPONSE, data: { kind: "data", TAF } }) as const;

/** The weather of a METAR with `raw_text`, for which AWC gives `wx_string`, and what is reported. */
function weatherOf(raw_text: string | undefined, wx_string: string) {
  const { options, reports } = collecting();
  const text = raw_text === undefined ? {} : { raw_text };
  const response = metars({ kind: "METAR", ...PLACE, ...text, wx_string });
  const [feature] = metarsToGeoJson(response, options).features;
  return { weather: feature?.properties.weather, messages: reports.map(({ message }) => message) };
}

const missing = (codes: string) => [`has weather that is not in its text, ${codes}`];

describe("weather that AWC finds inside of other words", () => {
  it.each([
    ["GRID, a wind", "TAF NZSP 9000 IC SKC QNH2884INS ALL WINDS GRID", "IC GR", "IC", "GR"],
    ["GRID, after NSW", "TAF NZFX 9999 NSW SCT010 GRID29013G24KT", "NSWGR", "NSW", "GR"],
    ["GRID, after other weather", "TAF NZFX 4800 TSRA GRID29013KT", "TSRAGR", "TSRA", "GR"],
    ["a remark", "TAF SBSM 4000 TSRA BKN030 RMK PEB", "TSRA PE", "TSRA", "PE"],
    ["the name of a station", "TAF LBPG 0800 FG BKN002 BY LBSA", "FG SA", "FG", "SA"],
    ["a wind that is misspelled", "METAR MHLM VBR02KT 9000 -DZ BKN010", "-DZ BR", "-DZ", "BR"],
    ["a group with a sign", "TAF NZWD 9999 RA GRID21008KT", "RA +GR", "RA", "GR"],
    ["a sign with a space", "TAF NZWD 9999 RA GRID21008KT", "RA - GR", "RA", "GR"],
    ["a descriptor of its own", "TAF LBPG 9000 BLSN BY LBSA", "BLSN BLSA", "BLSN", "SA"],
    ["several words", "TAF NZWD 9999 RA GRID21008KT BY LBSA", "RA GR SA", "RA", "GR SA"],
  ])("is left out and reported: %s", (_name, text, given, weather, codes) => {
    expect(weatherOf(text, given)).toEqual({ weather, messages: missing(codes) });
  });

  it("leaves nothing when there is no other weather", () => {
    const text = "TAF NZSP 05014KT 9999 FEW020 QNH2884INS ALL WINDS GRID";
    expect(weatherOf(text, "GR")).toEqual({ weather: undefined, messages: missing("GR") });
  });

  it("says which period of a TAF has it", () => {
    const { options, reports } = collecting();
    const response = tafs(
      { kind: "TAF" },
      {
        kind: "TAF",
        ...PLACE,
        raw_text: "TAF NZFX 9999 SCT010 GRID34010KT TEMPO 3120/3124 4800 -SN",
        forecast: [
          { kind: "forecast", wx_string: "-SN" },
          { kind: "forecast", wx_string: "GR" },
        ],
      },
    );
    const { features } = tafsToGeoJson(response, options);
    expect(features.map(({ properties }) => properties.weather)).toEqual(["-SN", undefined]);
    expect(reports).toEqual([
      { path: "data.TAF[0]", message: "has no position" },
      { path: "data.TAF[1].forecast[1].wx_string", message: missing("GR")[0] },
    ]);
  });

  it("is not reported for a METAR without a position, which is left out", () => {
    const { options, reports } = collecting();
    const metar = { kind: "METAR", raw_text: "METAR MHLM VBR02KT", wx_string: "BR" } as const;
    expect(metarsToGeoJson(metars(metar), options).features).toEqual([]);
    expect(reports).toEqual([{ path: "data.METAR[0]", message: "has no position" }]);
  });
});

describe("weather that the text has", () => {
  it.each([
    ["that AWC splits", "TAF EDHI 3000 SHRAGS", "SHRA SHGS"],
    ["with a sign, that AWC splits", "METAR KJFK 2SM -RASN", "-RA -SN"],
    ["with a slash, and in another order", "TAF OISS 3000 TS/SHRA BR SCT010", "SHRA TS BR"],
    ["with a space after the sign", "TAF OKKK 3000 - TSRA FEW025CB", "- TSRA"],
    ["nearby", "METAR KJFK 10SM VCSH", "VCSH"],
    ["next to the visibility", "METAR KJFK 3SMBR OVC010", "BR"],
    ["next to clouds", "TAF OISS 3000 TSRABKN012CB", "TSRA"],
    ["at the end of the text", "TAF OERS 3000 BLDU=", "BLDU"],
    ["with an old code", "METAR KJFK 2SM PE", "PE"],
    ["that is hail, also with a wind on the grid", "TAF NZFX 4800 SHGR GRID29013KT", "SHGR"],
    ["as CAVOK, for which AWC gives NSW", "TAF OERS 33012KT CAVOK", "NSW"],
    ["and a code that is not known", "METAR KJFK 2SM XX RA", "XX RA"],
  ])("stays as it is: %s", (_name, text, weather) => {
    expect(weatherOf(text, weather)).toEqual({ weather, messages: [] });
  });

  it("stays when AWC does not give the text", () => {
    expect(weatherOf(undefined, "-RA")).toEqual({ weather: "-RA", messages: [] });
  });
});
