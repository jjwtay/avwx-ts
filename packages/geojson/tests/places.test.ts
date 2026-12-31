import {
  metarsToGeoJson,
  pirepsToGeoJson,
  stationsToGeoJson,
  tafsToGeoJson,
} from "@avwx-ts/geojson/awc";
import type { METAR } from "@avwx-ts/awc/metar";
import type { AircraftReport } from "@avwx-ts/awc/pirep";
import type { Station } from "@avwx-ts/awc/station";
import type { TAF } from "@avwx-ts/awc/taf";
import type { FeatureCollection, Point } from "geojson";
import { describe, expect, expectTypeOf, it } from "vitest";

import type { MetarProperties } from "../src/index.js";
import { collecting, RESPONSE } from "./helpers.js";

const metars = (...METAR: readonly METAR[]) =>
  ({ ...RESPONSE, data: { kind: "data", METAR } }) as const;
const tafs = (...TAF: readonly TAF[]) => ({ ...RESPONSE, data: { kind: "data", TAF } }) as const;
const pireps = (...AircraftReport: readonly AircraftReport[]) =>
  ({ ...RESPONSE, data: { kind: "data", AircraftReport } }) as const;
const stations = (...Station: readonly Station[]) =>
  ({ ...RESPONSE, data: { kind: "data", Station } }) as const;

const KENNEDY = { latitude: 40.6392, longitude: -73.7639 } as const;

describe("metarsToGeoJson", () => {
  it("gives a point with units in the names of its properties", () => {
    const collection = metarsToGeoJson(
      metars({
        kind: "METAR",
        ...KENNEDY,
        raw_text: "METAR KJFK 261951Z -RA ...",
        station_id: "KJFK",
        observation_time: "2026-12-26T19:51:00.000Z",
        metar_type: "METAR",
        temp_c: 7.8,
        dewpoint_c: -4.4,
        wind_dir_degrees: "240",
        wind_speed_kt: 14,
        wind_gust_kt: 22,
        visibility_statute_mi: "10+",
        altim_in_hg: 30.31,
        sea_level_pressure_mb: 1026.4,
        wx_string: "-RA",
        sky_condition: [
          { kind: "sky_condition", sky_cover: "FEW", cloud_base_ft_agl: 12000 },
          { kind: "sky_condition", sky_cover: "BKN", cloud_base_ft_agl: 2500 },
        ],
        flight_category: "MVFR",
        elevation_m: 3,
      }),
    );
    expectTypeOf(collection).toEqualTypeOf<FeatureCollection<Point, MetarProperties>>();
    expect(collection).toEqual({
      type: "FeatureCollection",
      features: [
        {
          type: "Feature",
          geometry: { type: "Point", coordinates: [-73.7639, 40.6392] },
          properties: {
            product: "metar",
            stationId: "KJFK",
            observedAt: "2026-12-26T19:51:00.000Z",
            reportType: "METAR",
            flightCategory: "MVFR",
            ceilingFtAgl: 2500,
            temperatureC: 7.8,
            dewpointC: -4.4,
            windDirectionDeg: 240,
            windSpeedKt: 14,
            windGustKt: 22,
            visibilitySm: 10,
            visibilityIsMore: true,
            altimeterInHg: 30.31,
            seaLevelPressureHpa: 1026.4,
            weather: "-RA",
            clouds: [
              { cover: "FEW", baseFtAgl: 12000 },
              { cover: "BKN", baseFtAgl: 2500 },
            ],
            elevationM: 3,
            rawText: "METAR KJFK 261951Z -RA ...",
          },
        },
      ],
    });
  });

  it("leaves out what the report does not have, and keeps a zero", () => {
    const [feature] = metarsToGeoJson(
      metars({ kind: "METAR", latitude: 0, longitude: 0, temp_c: 0, wind_dir_degrees: "VRB" }),
    ).features;
    expect(feature?.geometry.coordinates).toEqual([0, 0]);
    expect(feature?.properties).toEqual({
      product: "metar",
      temperatureC: 0,
      windIsVariable: true,
    });
  });

  it("leaves out a report without a position, and reports it", () => {
    const { options, reports } = collecting();
    const response = metars({ kind: "METAR", latitude: 1 }, { kind: "METAR", ...KENNEDY });
    expect(metarsToGeoJson(response, options).features).toHaveLength(1);
    expect(reports).toEqual([{ path: "data.METAR[0]", message: "has no position" }]);
  });

  it("knows what AWC writes for an unknown position and elevation", () => {
    const { options, reports } = collecting();
    const nowhere = { kind: "METAR", latitude: -99.99, longitude: -99.99 } as const;
    const response = metars(nowhere, { kind: "METAR", ...KENNEDY, elevation_m: 9999 });
    const { features } = metarsToGeoJson(response, options);
    expect(features.map(({ properties }) => properties)).toEqual([{ product: "metar" }]);
    expect(reports).toEqual([{ path: "data.METAR[0]", message: "has no position" }]);
  });

  it("gives an empty collection without reports", () => {
    const response = { ...RESPONSE, data: { kind: "data" } } as const;
    expect(metarsToGeoJson(response)).toEqual({ type: "FeatureCollection", features: [] });
  });
});

describe("tafsToGeoJson", () => {
  it("gives a feature for each period, with its own category", () => {
    const { features } = tafsToGeoJson(
      tafs({
        kind: "TAF",
        ...KENNEDY,
        station_id: "KJFK",
        issue_time: "T0",
        valid_time_from: "T1",
        valid_time_to: "T9",
        forecast: [
          {
            kind: "forecast",
            fcst_time_from: "T1",
            fcst_time_to: "T4",
            visibility_statute_mi: "6+",
            sky_condition: [
              { kind: "sky_condition", sky_cover: "OVC", cloud_base_ft_agl: 800, cloud_type: "CB" },
            ],
            wind_shear_hgt_ft_agl: 2000,
            wind_shear_dir_degrees: 210,
            wind_shear_speed_kt: 45,
          },
          {
            kind: "forecast",
            fcst_time_from: "T4",
            fcst_time_to: "T9",
            change_indicator: "BECMG",
            time_becoming: "T5",
            probability: 40,
            turbulence_condition: [
              {
                kind: "turbulence_condition",
                turbulence_intensity: "2",
                turbulence_min_alt_ft_agl: 0,
                turbulence_max_alt_ft_agl: 4000,
              },
            ],
          },
        ],
      }),
    );
    const shared = {
      product: "taf",
      stationId: "KJFK",
      issuedAt: "T0",
      tafValidFrom: "T1",
      tafValidTo: "T9",
    };
    expect(features.map(({ properties }) => properties)).toEqual([
      {
        ...shared,
        validFrom: "T1",
        validTo: "T4",
        flightCategory: "IFR",
        ceilingFtAgl: 800,
        visibilitySm: 6,
        visibilityIsMore: true,
        clouds: [{ cover: "OVC", baseFtAgl: 800, type: "CB" }],
        windShear: { heightFtAgl: 2000, directionDeg: 210, speedKt: 45 },
      },
      {
        ...shared,
        validFrom: "T4",
        validTo: "T9",
        change: "BECMG",
        changeCompleteAt: "T5",
        probabilityPercent: 40,
        turbulence: [{ intensity: "2", baseFtAgl: 0, topFtAgl: 4000 }],
      },
    ]);
  });
});

describe("pirepsToGeoJson", () => {
  it("gives a point with icing and turbulence", () => {
    const { features } = pirepsToGeoJson(
      pireps({
        kind: "AircraftReport",
        latitude: 43.8689,
        longitude: -72.8413,
        observation_time: "T",
        aircraft_ref: "E135",
        altitude_ft_msl: 12500,
        report_type: "Urgent PIREP",
        temp_c: -13,
        icing_condition: [
          {
            kind: "icing_condition",
            icing_type: "RIME",
            icing_intensity: "LGT",
            icing_base_ft_msl: 12500,
            icing_top_ft_msl: 13000,
          },
        ],
        turbulence_condition: [
          { kind: "turbulence_condition", turbulence_intensity: "MOD", turbulence_freq: "OCNL" },
        ],
        sky_condition: [{ kind: "sky_condition", sky_cover: "OVC", cloud_top_ft_msl: 6800 }],
        quality_control_flags: { kind: "quality_control_flags", bad_location: "TRUE" },
      }),
    );
    expect(features[0]?.properties).toEqual({
      product: "pirep",
      observedAt: "T",
      reportType: "PIREP",
      isUrgent: true,
      aircraftType: "E135",
      altitudeFtMsl: 12500,
      temperatureC: -13,
      icing: [{ type: "RIME", intensity: "LGT", baseFtMsl: 12500, topFtMsl: 13000 }],
      turbulence: [{ intensity: "MOD", frequency: "OCNL" }],
      clouds: [{ cover: "OVC", topFtMsl: 6800 }],
      positionIsDoubtful: true,
    });
  });

  it("leaves out an altitude of 0, which AWC gives when it is not known", () => {
    const report = { kind: "AircraftReport", ...KENNEDY, altitude_ft_msl: 0 } as const;
    expect(pirepsToGeoJson(pireps(report)).features[0]?.properties).toEqual({ product: "pirep" });
  });
});

describe("stationsToGeoJson", () => {
  const LFBT = { kind: "Station", station_id: "LFBT", latitude: 43.189 } as const;

  it("takes one coordinate that is missing as 0", () => {
    const { features } = stationsToGeoJson(
      stations({
        ...LFBT,
        icao_id: "LFBT",
        site: "Tarbes",
        country: "FR",
        site_type: { kind: "site_type", METAR: {}, TAF: {} },
      }),
    );
    expect(features).toEqual([
      {
        type: "Feature",
        geometry: { type: "Point", coordinates: [0, 43.189] },
        properties: {
          product: "station",
          stationId: "LFBT",
          icaoId: "LFBT",
          name: "Tarbes",
          country: "FR",
          reports: ["METAR", "TAF"],
        },
      },
    ]);
  });

  it("leaves out a station with the position that AWC writes for none, and a name of UNK", () => {
    const nowhere = { ...LFBT, latitude: -99.99, longitude: -99.99 };
    expect(stationsToGeoJson(stations(nowhere)).features).toEqual([]);
    const unnamed = { ...LFBT, site: "UNK", elevation_m: 9999 };
    expect(stationsToGeoJson(stations(unnamed)).features[0]?.properties).toEqual({
      product: "station",
      stationId: "LFBT",
    });
  });

  it("leaves out a station without both, and reports it", () => {
    const { options, reports } = collecting();
    const response = stations({ kind: "Station", station_id: "NCPL" }, LFBT);
    expect(stationsToGeoJson(response, options).features).toHaveLength(1);
    expect(reports).toEqual([{ path: "data.Station[0]", message: "has no position" }]);
  });
});
