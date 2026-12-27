/** What the page about the symbols shows, drawn by `@avwx-ts/symbols` itself. */
import {
  gairmetStyle,
  type AreaStyle,
  icaoStyle,
  type IcaoWeather,
  icaoSymbol,
  type MapSymbol,
  pirepSymbol,
  scallopedPath,
  sigmetStyle,
  stationSymbol,
  type StationWeather,
  weatherSymbol,
  windBarb,
} from "@avwx-ts/symbols";

/** An image, and what makes it. */
export interface Item {
  readonly svg: string;
  readonly code: string;
  readonly label: string;
}

function itemOf(code: string, symbol: MapSymbol | undefined): Item {
  if (symbol === undefined) {
    throw new Error(`${code} has no symbol`);
  }
  return { code, svg: symbol.svg, label: symbol.label };
}

const SIZE = 48;

export const turbulence: readonly Item[] = [
  "NEG",
  "SMTH-LGT",
  "LGT",
  "LGT-MOD",
  "MOD",
  "MOD-SEV",
  "SEV",
  "EXTM",
].map((intensity) =>
  itemOf(intensity, pirepSymbol({ turbulence: [{ intensity }] }, { size: SIZE })),
);

export const icing: readonly Item[] = [
  "NEG",
  "NEGclr",
  "TRC",
  "TRC-LGT",
  "LGT",
  "LGT-MOD",
  "MOD",
  "MOD-SEV",
  "SEV",
].map((intensity) => itemOf(intensity, pirepSymbol({ icing: [{ intensity }] }, { size: SIZE })));

export const otherPireps: readonly Item[] = [
  itemOf(
    "MOD, and LGT RIME",
    pirepSymbol(
      { turbulence: [{ intensity: "MOD" }], icing: [{ intensity: "LGT", type: "RIME" }] },
      { size: SIZE },
    ),
  ),
  itemOf("Not known", pirepSymbol({ turbulence: [{}] }, { size: SIZE })),
  itemOf("Neither", pirepSymbol({}, { size: SIZE })),
];

const STATIONS: Readonly<Record<string, StationWeather>> = {
  VFR: {
    stationId: "KDEN",
    temperatureC: 21,
    dewpointC: 2,
    visibilitySm: 10,
    altimeterInHg: 30.12,
    clouds: [{ cover: "FEW" }],
    windDirectionDeg: 330,
    windSpeedKt: 15,
    flightCategory: "VFR",
  },
  MVFR: {
    stationId: "KJFK",
    temperatureC: 12,
    dewpointC: 9,
    visibilitySm: 5,
    altimeterInHg: 29.92,
    clouds: [{ cover: "BKN" }],
    ceilingFtAgl: 2500,
    weather: "-RA",
    windDirectionDeg: 190,
    windSpeedKt: 25,
    flightCategory: "MVFR",
  },
  IFR: {
    stationId: "KORD",
    temperatureC: -2,
    dewpointC: -4,
    visibilitySm: 1.5,
    altimeterInHg: 29.61,
    clouds: [{ cover: "OVC" }],
    ceilingFtAgl: 800,
    weather: "SN",
    windDirectionDeg: 350,
    windSpeedKt: 55,
    flightCategory: "IFR",
  },
  LIFR: {
    stationId: "KSFO",
    temperatureC: 10,
    dewpointC: 10,
    visibilitySm: 0.25,
    altimeterInHg: 30.02,
    clouds: [{ cover: "OVX" }],
    verticalVisibilityFt: 200,
    weather: "FG",
    windSpeedKt: 0,
    windDirectionDeg: 0,
    flightCategory: "LIFR",
  },
};

export const stations: readonly Item[] = Object.entries(STATIONS).map(([category, weather]) =>
  itemOf(category, stationSymbol(weather, { size: 200, units: "aviation" })),
);

export const weather: readonly Item[] = [
  "-RA",
  "RA",
  "+RA",
  "-SN",
  "SN",
  "+SN",
  "-DZ",
  "FZRA",
  "FZDZ",
  "SHRA",
  "SHSN",
  "TS",
  "TSRA",
  "+TSRA",
  "GR",
  "PL",
  "BR",
  "FG",
  "HZ",
  "FU",
  "DU",
  "SS",
  "SQ",
  "FC",
].map((code) => itemOf(code, weatherSymbol(code, { size: 40 })));

export const winds: readonly Item[] = [0, 5, 10, 15, 25, 50, 65].map((windSpeedKt) =>
  itemOf(
    `${windSpeedKt} kt`,
    windBarb({ windDirectionDeg: windSpeedKt === 0 ? 0 : 300, windSpeedKt }, { size: 150 }),
  ),
);

const CHART: Readonly<Record<string, IcaoWeather>> = {
  "TURB MOD": { hazard: "TURB", qualifier: "MOD" },
  "TURB SEV": { hazard: "TURB", qualifier: "SEV" },
  "ICE MOD": { hazard: "ICE", qualifier: "MOD" },
  "ICE SEV": { hazard: "ICE", qualifier: "SEV" },
  VOLCANO: { hazard: "VOLCANO", qualifier: "ETNA" },
  TC: { hazard: "TC" },
  "RDOACT CLD": { hazard: "RDOACT CLD" },
  SS: { hazard: "SS" },
  DS: { hazard: "DS" },
  MTW: { hazard: "MTW" },
  MT_OBSC: { hazard: "MT_OBSC" },
  SFC_WND: { hazard: "SFC_WND", windSpeedKt: 30 },
  TROPOPAUSE: { hazard: "TROPOPAUSE", levelFtMsl: 34_000 },
  FZLVL: { hazard: "FZLVL", levelFtMsl: 10_000 },
  JETSTREAM: {
    hazard: "JETSTREAM",
    windDirectionDeg: 270,
    windSpeedKt: 120,
    levelFtMsl: 32_000,
  },
};

export const chart: readonly Item[] = Object.entries(CHART).map(([code, hazard]) =>
  itemOf(code, icaoSymbol(hazard, { size: SIZE })),
);

/** An area as a map can draw it. */
export interface Area {
  readonly code: string;
  readonly path: string;
  readonly style: AreaStyle;
}

const CORNERS = [
  [16, 24],
  [96, 12],
  [184, 40],
  [168, 104],
  [48, 108],
  [16, 24],
] as const;
const PLAIN = `M${CORNERS.map((corner) => corner.join(" ")).join("L")}Z`;

export const areas: readonly Area[] = [
  {
    code: "SIGMET, TURB SEV",
    path: PLAIN,
    style: sigmetStyle({ hazard: "TURB", qualifier: "SEV", baseFtMsl: 25_000, topFtMsl: 39_000 }),
  },
  {
    code: "SIGMET, ICE SEV",
    path: PLAIN,
    style: sigmetStyle({ hazard: "ICE", qualifier: "SEV", topFtMsl: 18_000 }),
  },
  {
    code: "SIGMET, CONVECTIVE",
    path: PLAIN,
    style: sigmetStyle({ hazard: "CONVECTIVE", topFtMsl: 45_000 }),
  },
  {
    code: "G-AIRMET, IFR",
    path: PLAIN,
    style: gairmetStyle({ hazard: "IFR", dueTo: "CIG BLW 010" }),
  },
  {
    code: "G-AIRMET, MT_OBSC",
    path: PLAIN,
    style: gairmetStyle({ hazard: "MT_OBSC" }),
  },
  {
    code: "Chart, CB",
    path: scallopedPath(CORNERS),
    style: icaoStyle({ hazard: "CB", qualifier: "ISOL EMBD", topFtMsl: 45_000 }),
  },
  {
    code: "Chart, TURB",
    path: PLAIN,
    style: icaoStyle({ hazard: "TURB", qualifier: "MOD", baseFtMsl: 24_000, topFtMsl: 36_000 }),
  },
];
