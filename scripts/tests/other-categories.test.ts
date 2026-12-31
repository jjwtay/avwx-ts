import { parseMetars } from "@avwx-ts/awc-parser/metar";
import { metarsToGeoJson } from "@avwx-ts/geojson/awc";
import { saxAdapter } from "@xmlez/adapter-sax";
import { describe, expect, it } from "vitest";

import { otherCategories } from "../check-live/other-categories.ts";

/** A METAR with a hidden sky, for which AWC gives `category`. */
const metar = (category: string, visibilitySm: number, verticalVisibilityFt: number) =>
  `<METAR><raw_text>METAR ENHF ${visibilitySm}SM VV${verticalVisibilityFt}</raw_text><station_id>ENHF</station_id><latitude>70.681</latitude><longitude>23.677</longitude><visibility_statute_mi>${visibilitySm}</visibility_statute_mi><sky_condition sky_cover="OVX"/><vert_vis_ft>${verticalVisibilityFt}</vert_vis_ft>${category}</METAR>`;

const given = (category: string) => `<flight_category>${category}</flight_category>`;

/** What is found in a file with `reports`. */
function found(...reports: readonly string[]): readonly string[] {
  const xml = `<response><request_index>1</request_index><data_source name="metars"/><request type="retrieve"/><errors/><warnings/><time_taken_ms>1</time_taken_ms><data num_results="${reports.length}">${reports.join("")}</data></response>`;
  const response = parseMetars(xml, saxAdapter);
  return otherCategories(
    response,
    metarsToGeoJson(response).features.map(({ properties }) => properties),
  );
}

describe("otherCategories", () => {
  it("finds nothing when AWC gives the same", () => {
    expect(found(metar(given("LIFR"), 1.37, 300), metar(given("IFR"), 1.37, 800))).toEqual([]);
  });

  it("finds a METAR for which AWC gives another, or none", () => {
    expect(found(metar(given("IFR"), 1.37, 300), metar("", 1.37, 800))).toEqual([
      "2 have another flight category, such as METAR ENHF 1.37SM VV300",
    ]);
  });

  it("knows that AWC does not count a vertical visibility of 0", () => {
    expect(found(metar(given("IFR"), 1.37, 0), metar(given("VFR"), 7, 0))).toEqual([]);
  });

  it("finds another category for a vertical visibility of 0 that this does not explain", () => {
    expect(found(metar(given("MVFR"), 1.37, 0))).toHaveLength(1);
    expect(found(metar("", 1.37, 0))).toHaveLength(1);
  });
});
