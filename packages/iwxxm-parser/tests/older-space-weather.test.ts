import { describe, expect, it } from "vitest";

import { ADAPTERS } from "./helpers/adapters.js";
import { fixture } from "./helpers/fixture.js";
import { only, readAndTold, report, TIME } from "./helpers/older-reports.js";

const spaceWeather = (version: string, content: string) =>
  report("SpaceWeatherAdvisory", version, `<issuingSpaceWeatherCentre/>${content}`);

const PHENOMENA = "http://codes.wmo.int/49-2/SpaceWxPhenomena";
const LOCATIONS = "http://codes.wmo.int/49-2/SpaceWxLocation";
const NOTHING = "http://codes.wmo.int/common/nil/nothingOfOperationalSignificance";

const phenomena = (...codes: readonly string[]) =>
  codes.map((code) => `<phenomenon xlink:href="${PHENOMENA}/${code}"/>`).join("");

const analysis = (regions: string) =>
  `<analysis><SpaceWeatherAnalysis gml:id="a" timeIndicator="FORECAST"><phenomenonTime>${TIME}</phenomenonTime>${regions}</SpaceWeatherAnalysis></analysis>`;

const region = (id: string, location: string) =>
  `<region><SpaceWeatherRegion gml:id="${id}"><location/><locationIndicator xlink:href="${LOCATIONS}/${location}"/></SpaceWeatherRegion></region>`;

describe.each(ADAPTERS)("an older advisory for space weather, with %s", (_name, adapter) => {
  const read = (xml: string) => readAndTold(xml, adapter);

  it("has the effects, and the intensity with the regions", () => {
    const { document, told } = read(
      spaceWeather(
        "2021-2",
        phenomena("HF_COM_MOD", "GNSS_MOD") +
          analysis(region("n", "HNH") + region("d", "DAYLIGHT_SIDE")),
      ),
    );
    const advisory = only(document, "SpaceWeatherAdvisory");
    expect(advisory.effect).toEqual(["HF_COM", "GNSS"]);
    const [part, ...others] =
      advisory.analysis?.[0]?.SpaceWeatherAnalysis?.intensityAndRegion ?? [];
    expect(others).toEqual([]);
    expect(part).toMatchObject({
      SpaceWeatherIntensityAndRegion: {
        intensity: "MOD",
        region: [
          {
            SpaceWeatherRegion: { id: "n", locationIndicator: [{ href: `${LOCATIONS}/HNH` }] },
          },
          {
            SpaceWeatherRegion: {
              id: "d",
              locationIndicator: [{ href: `${LOCATIONS}/DAYSIDE` }],
            },
          },
        ],
      },
    });
    expect(told).toEqual([]);
  });

  it("says that nothing is expected, and tells of the intensities, which have no place then", () => {
    const { document, told } = read(
      spaceWeather(
        "2023-1",
        phenomena("HF_COM_SEV", "HF_COM_MOD") + analysis(`<region nilReason="${NOTHING}"/>`),
      ),
    );
    const advisory = only(document, "SpaceWeatherAdvisory");
    expect(advisory.effect).toEqual(["HF_COM"]);
    expect(advisory.analysis?.[0]?.SpaceWeatherAnalysis?.intensityAndRegion).toEqual([
      { nilReason: NOTHING },
    ]);
    expect(told).toEqual([
      "/SpaceWeatherAdvisory/phenomenon[0]: unknown element",
      "/SpaceWeatherAdvisory/phenomenon[1]: unknown element",
    ]);
  });

  it("does not guess which region has which intensity", () => {
    const { document, told } = read(
      spaceWeather("3.0", phenomena("HF_COM_SEV", "GNSS_MOD") + analysis(region("n", "HNH"))),
    );
    const advisory = only(document, "SpaceWeatherAdvisory");
    expect(advisory.effect).toEqual(["HF_COM", "GNSS"]);
    expect(advisory.analysis?.[0]?.SpaceWeatherAnalysis?.intensityAndRegion).toEqual([
      { nilReason: "http://codes.wmo.int/common/nil/unknown" },
    ]);
    expect(told).toEqual([
      "/SpaceWeatherAdvisory/phenomenon[0]: unknown element",
      "/SpaceWeatherAdvisory/phenomenon[1]: unknown element",
      "/SpaceWeatherAdvisory/analysis[0]/SpaceWeatherAnalysis/region: unknown element",
    ]);
  });

  it("tells of a phenomenon that is not known, and then does not know the intensity", () => {
    const { document, told } = read(
      spaceWeather("3.0", phenomena("HF_COM_MOD", "AURORA") + analysis(region("n", "HNH"))),
    );
    expect(only(document, "SpaceWeatherAdvisory").effect).toEqual(["HF_COM"]);
    expect(told).toEqual([
      "/SpaceWeatherAdvisory/phenomenon[0]: unknown element",
      "/SpaceWeatherAdvisory/phenomenon[1]: unknown element",
      "/SpaceWeatherAdvisory/analysis[0]/SpaceWeatherAnalysis/region: unknown element",
    ]);
  });

  it("of the United States is read without the intensity, as nothing is expected", () => {
    const { document, told } = read(fixture("older-space-weather"));
    const advisory = only(document, "SpaceWeatherAdvisory");
    expect(advisory.convertedFrom).toBe("2023-1");
    expect(advisory.effect).toEqual(["GNSS"]);
    expect(advisory.analysis).toHaveLength(5);
    expect(told).toEqual([
      "/MeteorologicalBulletin/meteorologicalInformation[0]/SpaceWeatherAdvisory/phenomenon: unknown element",
    ]);
  });
});
