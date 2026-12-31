import type {
  VolcanicAshConcentrationProperties,
  VolcanoObservatoryNoticeProperties,
} from "@avwx-ts/geojson";
import {
  volcanicAshConcentrationsToGeoJson,
  volcanoObservatoryNoticesToGeoJson,
} from "@avwx-ts/geojson/iwxxm";
import type { FeatureCollection, MultiPolygon, Point, Polygon } from "geojson";
import { describe, expect, expectTypeOf, it } from "vitest";

import { collecting } from "./helpers.js";
import { center, instant, moment, NAMESPACES, parse, patch, ring } from "./iwxxm-xml.js";

const NIL = "http://codes.wmo.int/iwxxm/nil";
const CODES = "http://codes.wmo.int/iwxxm";
const SQUARE = "0 0 0 10 10 10 10 0 0 0";

const level = (value: string, uom = "M", reference = "MSL") =>
  `<ElevatedLevel gml:id="l"><elevation uom="${uom}">${value}</elevation><verticalReference>${reference}</verticalReference></ElevatedLevel>`;

const PLACE = `<phenomenonGeometry><gml:Point gml:id="p"><gml:pos>-10.5 20.25</gml:pos></gml:Point></phenomenonGeometry>`;

/** A feature. `category` and `time` are of its own. */
const feature = (
  code: string,
  geometry: string,
  property = "",
  { category = "volcanicObservations", time = instant("00") } = {},
) =>
  `<feature><MeteorologicalFeature gml:id="f"><phenomenonCategory>${category}</phenomenonCategory>${time}<phenomenon xlink:href="${CODES}/MeteorologicalFeature/${code}"/>${geometry}${property && `<phenomenonProperty>${property}</phenomenonProperty>`}</MeteorologicalFeature></feature>`;

const volcano = (more = "", geometry = PLACE) =>
  feature(
    "VOLCANO",
    geometry,
    `<Volcano gml:id="z"><name>MOUNT DONLON</name><IAVCEINumber>999001</IAVCEINumber><sourceElevation>${level("1000")}</sourceElevation>${more}</Volcano>`,
  );

const collection = (kind: string, features: string, end: string) =>
  parse(
    `<${kind} ${NAMESPACES} gml:id="r" reportStatus="NORMAL" permissibleUsage="OPERATIONAL">${moment("issueTime", "2026-01-01T00:10:00Z")}${center("originatingCentre", "DONLON CENTER", "XXVO")}<phenomenonCategory>volcanicObservations</phenomenonCategory>${features}${end}</${kind}>`,
  );

const OF_VOLCANO = {
  centerId: "XXVO",
  centerName: "DONLON CENTER",
  issuedAt: "2026-01-01T00:10:00Z",
  remarks: "SMALL EXPLOSIONS",
  qualifier: "MOUNT DONLON",
  volcanoNumber: "999001",
};

const PREVIOUS = `<previousColourCode xlink:href="${CODES}/AviationColourCode/YELLOW"/>`;

function notice(features: string, previous = PREVIOUS) {
  const { options, reports } = collecting();
  const { features: converted } = volcanoObservatoryNoticesToGeoJson(
    collection(
      "VolcanoObservatoryNoticeForAviation",
      features,
      `<stateOrRegion>DONLON</stateOrRegion><noticeNumber>2026/7</noticeNumber><currentColourCode xlink:href="${CODES}/AviationColourCode/ORANGE"/>${previous}<contacts>DUTY SCIENTIST</contacts><remarks>SMALL EXPLOSIONS</remarks><nextNotice>WILL BE ISSUED BY 20260108/0000Z</nextNotice>`,
    ),
    options,
  );
  return { features: converted, reports };
}

const OF_NOTICE = {
  ...OF_VOLCANO,
  product: "volcano-observatory-notice",
  region: "DONLON",
  noticeNumber: "2026/7",
  colorCode: "ORANGE",
  previousColorCode: "YELLOW",
  contact: "DUTY SCIENTIST",
  nextNotice: "WILL BE ISSUED BY 20260108/0000Z",
  validAt: "2026-01-01T00:00:00Z",
};

const heightOfAsh = (geometry: string, movement = "SW") =>
  feature(
    "VOLCANIC_ASH",
    geometry,
    `<VolcanicAshCloudVerticalExtent gml:id="x"><heightSource>RADAR</heightSource><movement>${movement}</movement></VolcanicAshCloudVerticalExtent>`,
  );

const inside = (geometry: string) => `<phenomenonGeometry>${geometry}</phenomenonGeometry>`;

describe("volcanoObservatoryNoticesToGeoJson", () => {
  it("has the volcano with its color code, and the ash over it", () => {
    const { features, reports } = notice(
      volcano(
        `<activityStatus>ERUPTION_ONGOING</activityStatus>${moment("lastVolcanicAshEmission", "2025-12-31T23:30:00Z")}${moment("onsetTime", "2025-12-31T20:00:00Z")}`,
      ) + heightOfAsh(inside(level("15000", "[ft_i]"))),
    );
    expect(reports).toEqual([]);
    expect(features).toEqual([
      {
        type: "Feature",
        geometry: { type: "Point", coordinates: [20.25, -10.5] },
        properties: {
          ...OF_NOTICE,
          hazard: "VOLCANO",
          elevationFt: 3281,
          activity: "ERUPTION_ONGOING",
          eruptionFrom: "2025-12-31T20:00:00Z",
          lastAshAt: "2025-12-31T23:30:00Z",
          ashTopFtMsl: 15000,
          ashHeightSource: "RADAR",
          ashMovementDirection: "SW",
        },
      },
    ]);
  });

  it("has the period of an eruption", () => {
    const [{ properties } = { properties: undefined }] = notice(
      volcano(
        `<duration><gml:TimePeriod gml:id="d"><gml:beginPosition>2025-12-31T20:00:00Z</gml:beginPosition><gml:endPosition>2025-12-31T21:00:00Z</gml:endPosition></gml:TimePeriod></duration>`,
      ),
    ).features;
    expect(properties).toMatchObject({
      eruptionFrom: "2025-12-31T20:00:00Z",
      eruptionTo: "2025-12-31T21:00:00Z",
    });
  });

  it.each([
    [`<phenomenonGeometry nilReason="${NIL}/inapplicable"/>`, "has no ash cloud"],
    [`<phenomenonGeometry nilReason="${NIL}/unknown"/>`, "has ash of an unknown height"],
    [
      inside(`<ElevatedLevel xsi:nil="true" nilReason="${NIL}/unknown"/>`),
      "has ash of an unknown height",
    ],
  ])("says when there is no ash, or how high it is not known: %s", (geometry, message) => {
    const { features, reports } = notice(volcano() + heightOfAsh(geometry, "UNKNOWN"));
    expect(features).toHaveLength(1);
    expect(features[0]?.properties).not.toHaveProperty("ashTopFtMsl");
    expect(features[0]?.properties).not.toHaveProperty("ashMovementDirection");
    expect(reports).toEqual([{ path: "reports[0].feature[1]", message }]);
  });

  it("only uses heights above the sea", () => {
    const { features, reports } = notice(
      volcano() + heightOfAsh(inside(level("2000", "FT", "SFC"))),
    );
    expect(features[0]?.properties).not.toHaveProperty("ashTopFtMsl");
    expect(reports.map(({ message }) => message)).toEqual([
      "has a height that is not above the sea, but above SFC",
    ]);
  });

  it.each(["NIL", "UNKNOWN"])("leaves out an activity of %s", (status) => {
    const { features } = notice(volcano(`<activityStatus>${status}</activityStatus>`));
    expect(features[0]?.properties).not.toHaveProperty("activity");
  });

  it("leaves out a color code that is not given", () => {
    const { features } = notice(
      volcano(),
      `<previousColourCode xsi:nil="true" nilReason="${NIL}/unknown"/>`,
    );
    expect(features[0]?.properties).toMatchObject({ colorCode: "ORANGE" });
    expect(features[0]?.properties).not.toHaveProperty("previousColorCode");
  });

  it("has an area for ash that the wind lifts again", () => {
    const { features, reports } = notice(
      volcano() +
        feature(
          "RESUSPENDED_VOLCANIC_ASH",
          inside(
            `<ElevatedSurface gml:id="s"><gml:patches>${patch(ring(SQUARE))}</gml:patches></ElevatedSurface>`,
          ),
          `<ResuspendedVolcanicAsh gml:id="a"><height>${level("6000", "FT")}</height></ResuspendedVolcanicAsh>`,
        ),
    );
    expect(reports).toEqual([]);
    expect(features).toHaveLength(2);
    expect(features[1]?.geometry.type).toBe("Polygon");
    expect(features[1]?.properties).toEqual({
      ...OF_NOTICE,
      hazard: "VA",
      isResuspended: true,
      topFtMsl: 6000,
    });
  });

  it("reports what has no place, is a link or is not known", () => {
    const { features, reports } = notice(
      `${volcano("", `<phenomenonGeometry nilReason="${NIL}/unknown"/>`)}<feature xlink:href="http://example.com"/>${feature("TURBULENCE", PLACE)}`,
    );
    expect(features).toEqual([]);
    expect(reports).toEqual([
      { path: "reports[0].feature[1]", message: "is a link, which is not followed" },
      { path: "reports[0].feature[2]", message: "has an unexpected phenomenon, TURBULENCE" },
      { path: "reports[0].feature[0]", message: "has no position" },
    ]);
    expect(notice(heightOfAsh(inside(level("3000")))).reports).toEqual([
      { path: "reports[0]", message: "has no volcano" },
    ]);
  });
});

/** An area of ash with at least `concentration`. */
const ash = (
  concentration: string,
  [base, top]: readonly [string, string],
  { uom = "mg/m3", hole = "", hour = "06", time = instant(hour), code = "VOLCANIC_ASH" } = {},
) =>
  feature(
    code,
    inside(
      `<ElevatedVolume gml:id="v"><gml:patches>${patch(ring(SQUARE), ...(hole ? [ring(hole)] : []))}</gml:patches><upperElevation uom="FL">${top}</upperElevation><upperVerticalReference>STD</upperVerticalReference>${base}</ElevatedVolume>`,
    ),
    `<VolcanicAshCloudConcentration gml:id="c"><ashDensityEqualsOrExceeds uom="${uom}">${concentration}</ashDensityEqualsOrExceeds></VolcanicAshCloudConcentration>`,
    { category: "volcanicForecasts", time },
  );

const lower = (value: string, uom = "FL", reference = "STD") =>
  `<lowerElevation uom="${uom}">${value}</lowerElevation><lowerVerticalReference>${reference}</lowerVerticalReference>`;

function concentrations(features: string, model = "") {
  const { options, reports } = collecting();
  const { features: converted } = volcanicAshConcentrationsToGeoJson(
    collection(
      "QuantitativeVolcanicAshConcentrationInformation",
      features,
      `${model}<remarks>SMALL EXPLOSIONS</remarks>`,
    ),
    options,
  );
  return { features: converted, reports };
}

const OF_CONCENTRATION = { ...OF_VOLCANO, product: "volcanic-ash-concentration" };

describe("volcanicAshConcentrationsToGeoJson", () => {
  it("has the volcano, and then the ash with the lowest concentration first", () => {
    const { features, reports } = concentrations(
      ash("10", [lower("300"), "400"]) +
        ash("0.2", [lower("0", "M", "MSL"), "450"], {
          time: '<phenomenonTime xlink:href="#h06"/>',
        }) +
        volcano() +
        ash("2", [lower("150"), "400"]),
      `${moment("dispersionModelInitialisationTime", "2025-12-31T23:00:00Z")}<dispersionModelAshCloudHeight>${level("12500", "FT")}</dispersionModelAshCloudHeight>`,
    );
    expect(reports).toEqual([]);
    const common = { ...OF_CONCENTRATION, baseTime: "2025-12-31T23:00:00Z" };
    const later = {
      ...common,
      hazard: "VA",
      validAt: "2026-01-01T06:00:00Z",
      isForecast: true,
    };
    expect(features.map(({ properties }) => properties)).toEqual([
      {
        ...common,
        hazard: "VOLCANO",
        validAt: "2026-01-01T00:00:00Z",
        elevationFt: 3281,
        ashTopFtMsl: 12500,
      },
      { ...later, minConcentrationMgM3: 0.2, baseFtMsl: 0, topFtMsl: 45000 },
      { ...later, minConcentrationMgM3: 2, baseFtMsl: 15000, topFtMsl: 40000 },
      { ...later, minConcentrationMgM3: 10, baseFtMsl: 30000, topFtMsl: 40000 },
    ]);
    expect(features.map(({ geometry }) => geometry.type)).toEqual([
      "Point",
      "Polygon",
      "Polygon",
      "Polygon",
    ]);
  });

  it("keeps a hole, where there is less ash", () => {
    const [{ geometry } = { geometry: undefined }] = concentrations(
      ash("0.2", [lower("150"), "450"], { hole: "2 2 2 4 4 4 2 2" }),
    ).features;
    expect(geometry?.type === "Polygon" && geometry.coordinates).toHaveLength(2);
  });

  it("converts the unit, and reports one that it does not know", () => {
    const { features, reports } = concentrations(
      ash("0.005", [lower("150"), "450"], { uom: "g/m3" }) +
        ash("7", [lower("150"), "450"], { uom: "ppm" }),
    );
    expect(features.map(({ properties }) => properties.minConcentrationMgM3)).toEqual([
      undefined,
      5,
    ]);
    expect(reports).toEqual([
      { path: "reports[0].feature[1]", message: "has the unknown unit ppm" },
    ]);
  });

  it("knows ash that the wind lifts again", () => {
    const { features } = concentrations(
      ash("0.2", [lower("0", "FT", "SFC"), "100"], { code: "RESUSPENDED_VOLCANIC_ASH" }),
    );
    expect(features[0]?.properties).toMatchObject({
      hazard: "VA",
      isResuspended: true,
      baseFtMsl: 0,
    });
  });

  it("reports ash without an area, and does not say which of several volcanoes it is from", () => {
    const { features, reports } = concentrations(
      volcano() + volcano() + feature("VOLCANIC_ASH", "") + ash("2", [lower("150"), "400"]),
    );
    expect(features.map(({ properties }) => properties.qualifier)).toEqual([
      "MOUNT DONLON",
      "MOUNT DONLON",
      undefined,
    ]);
    expect(reports).toEqual([{ path: "reports[0].feature[2]", message: "has no position" }]);
  });
});

describe("the functions for volcanoes", () => {
  it("only convert the documents of their kind", () => {
    const document = collection(
      "QuantitativeVolcanicAshConcentrationInformation",
      volcano(),
      "<remarks/>",
    );
    expect(volcanoObservatoryNoticesToGeoJson(document).features).toEqual([]);
    expect(volcanicAshConcentrationsToGeoJson(document).features).toHaveLength(1);
    expect(volcanicAshConcentrationsToGeoJson(document).features[0]?.properties).not.toHaveProperty(
      "remarks",
    );
  });

  it("have the types of their features", () => {
    expectTypeOf(volcanoObservatoryNoticesToGeoJson).returns.toEqualTypeOf<
      FeatureCollection<Polygon | MultiPolygon | Point, VolcanoObservatoryNoticeProperties>
    >();
    expectTypeOf(volcanicAshConcentrationsToGeoJson).returns.toEqualTypeOf<
      FeatureCollection<Polygon | MultiPolygon | Point, VolcanicAshConcentrationProperties>
    >();
  });
});
