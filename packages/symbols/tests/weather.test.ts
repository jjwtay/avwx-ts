import { describe, expect, it } from "vitest";

import { weatherSymbol } from "../src/index.js";

const imageOf = (code: string): string | undefined =>
  weatherSymbol(code)?.svg.replace(/<title>.*<\/title>/, "");

/** All codes in the METARs of December 26, 2026, and others from the manual on codes. */
const CODES =
  "BR -RA -SN FG HZ -DZ -SHRA VCSH RA FZFG -SHSN DZ DRSN FU TS +RA UP PRFG SN BCFG BLSN -TSRA MIFG TSRA VCTS IC +DZ +SN VCFG -FZRA SHRA -FZDZ FZDZ SHSN SHGS DRSA BLDU DU -PL +TSRA -RASN RASN -RADZ TSGR +SHRA SG GR GS SQ FC SS +SS PO VA SA +TSRAGR".split(
    " ",
  );

describe("weatherSymbol", () => {
  it.each([
    ["-SN", "Light snow"],
    ["RA", "Rain"],
    ["+SHRA", "Heavy rain showers"],
    ["-RASN", "Light rain and snow"],
    ["FZFG", "Freezing fog"],
    ["-FZDZ", "Light freezing drizzle"],
    ["BCFG", "Patches of fog"],
    ["BLSN", "Blowing snow"],
    ["TS", "Thunderstorm"],
    ["+TSRAGR", "Thunderstorm with heavy rain and hail"],
    ["VCSH", "Showers nearby"],
    ["VCTS", "Thunderstorm nearby"],
    ["VCFG", "Fog nearby"],
    ["VC RA", "Rain nearby"],
    ["HZ VC -RA", "Haze, light rain nearby"],
    ["- TSRA", "Thunderstorm with light rain"],
    ["+ SHRA BR", "Heavy rain showers, mist"],
    ["+FC", "Tornado"],
    ["UP", "Unknown precipitation"],
  ])("reads %s", (code, label) => {
    expect(weatherSymbol(code)?.label).toBe(label);
  });

  it("draws every code, and says so when it does not know one", () => {
    const unknown = imageOf("XX");
    expect(CODES.filter((code) => code !== "UP" && imageOf(code) === unknown)).toEqual([]);
    expect(weatherSymbol("XX")?.label).toBe("Unknown weather, XX");
  });

  it("draws light, moderate and heavy precipitation differently", () => {
    for (const kind of ["RA", "SN", "DZ", "SHRA"]) {
      expect(new Set([`-${kind}`, kind, `+${kind}`].map(imageOf)).size).toBe(3);
    }
    expect(imageOf("+TSRA")).not.toBe(imageOf("-TSRA"));
    expect(imageOf("-RA")).not.toBe(imageOf("-SN"));
    expect(imageOf("VCFG")).not.toBe(imageOf("FG"));
  });

  it("draws several codes next to each other", () => {
    const symbol = weatherSymbol("-SN BR", { size: 20 });
    expect(symbol).toMatchObject({ label: "Light snow, mist", width: 40, anchor: [20, 10] });
  });

  it("gives nothing for no weather", () => {
    expect(["", " ", "NSW", "//"].map((code) => weatherSymbol(code))).toEqual(
      Array.from({ length: 4 }),
    );
  });

  it("cannot be given elements", () => {
    expect(weatherSymbol("<b>")?.svg).toContain("<title>Unknown weather, &lt;b&gt;</title>");
  });
});
