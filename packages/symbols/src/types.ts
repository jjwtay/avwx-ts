/** Shared public types of @avwx-ts/symbols. */

/**
 * Turns the coordinates of a mark into pixels of the image, by the six numbers that `transform` of a
 * canvas takes: `x` becomes `a * x + c * y + e`, and `y` becomes `b * x + d * y + f`.
 */
export type MarkTransform = readonly [
  a: number,
  b: number,
  c: number,
  d: number,
  e: number,
  f: number,
];

/** Lines and areas of a symbol. It is filled first, and then its lines are drawn, with round ends and corners. */
export interface SymbolPath {
  readonly type: "path";
  readonly transform: MarkTransform;
  /** The data of an SVG path, which `Path2D` takes too. */
  readonly data: string;
  /** The color of the filling. Without it, it is not filled. */
  readonly fill?: string;
  /** The color of the lines. Without it, it has none. */
  readonly stroke?: string;
  /** The width of the lines, before `transform`. */
  readonly strokeWidth?: number;
  /** The lengths of dashes and gaps, before `transform`. Without it, the lines are solid. */
  readonly dashes?: readonly number[];
}

/** A text of a symbol. Its edge is drawn first, with round corners, and then it is filled. */
export interface SymbolText {
  readonly type: "text";
  readonly transform: MarkTransform;
  readonly text: string;
  /** The left side, the middle or the right side of the text, by `align`. */
  readonly x: number;
  /** The height of the line that the letters stand on. */
  readonly y: number;
  readonly align: "left" | "center" | "right";
  /** As CSS writes it, and as `font` of a canvas takes it. */
  readonly font: string;
  /** The color of the letters. Without it, they are not filled. */
  readonly fill?: string;
  /** The color of the edge around them. Without it, they have none. */
  readonly stroke?: string;
  /** The width of that edge, before `transform`. */
  readonly strokeWidth: number;
}

/** A part of a symbol, as plain data. */
export type SymbolMark = SymbolPath | SymbolText;

/** An image for a place on a map. */
export interface MapSymbol {
  /** The image, a whole SVG document. */
  readonly svg: string;
  /**
   * The same image as plain data, the lowest first, for where SVG cannot be drawn, such as on a canvas
   * in a web worker.
   */
  readonly marks: readonly SymbolMark[];
  /** In pixels. */
  readonly width: number;
  /** In pixels. */
  readonly height: number;
  /** The pixel that lies on the place, from the left and from the top. */
  readonly anchor: readonly [x: number, y: number];
  /** The same for the same image, and only then, so that a map can keep one image for many places. */
  readonly key: string;
  /** What the symbol says, in English. It is the title of the image too. */
  readonly label: string;
}

/** The colors of the symbols of a PIREP, each as SVG writes it. */
export interface PirepColors {
  /** Of what the pilot says is not there. */
  readonly none: string;
  /** Of icing that the pilot has not said is not there, but that AWC infers is not: `NEGclr`. */
  readonly inferred: string;
  /** Up to light. */
  readonly light: string;
  /** From light to moderate, to moderate. */
  readonly moderate: string;
  /** From moderate to severe, to severe, and of wind shear. */
  readonly severe: string;
  /** All that can be extreme. */
  readonly extreme: string;
  /** Of what has an intensity that is missing or not known. */
  readonly unknown: string;
  /** Of the aircraft that stands for a report of neither. */
  readonly aircraft: string;
  /** Of the edge around the lines, which sets them off from the map. */
  readonly halo: string;
}

/** How symbols are drawn. */
export interface PirepSymbolOptions {
  /**
   * The height, and the width of each hazard, in pixels.
   *
   * @defaultValue 32
   */
  readonly size?: number;
  /**
   * The colors that are not the usual ones.
   *
   * @defaultValue The convention of the Aviation Weather Center: from blue over green, orange and
   * red to magenta.
   */
  readonly colors?: Partial<PirepColors>;
}

/** Turbulence or icing in one layer. */
export interface HazardLayer {
  /** The code of AWC, such as `NEG`, `TRC`, `LGT-MOD` or `SEV`. */
  readonly intensity?: string;
  /** The code of AWC. Only `LLWS`, for low-level wind shear, changes the symbol. */
  readonly type?: string;
}

/** What the symbol of a PIREP shows. The `PirepProperties` of `@avwx-ts/geojson` are one. */
export interface PirepWeather {
  readonly turbulence?: readonly HazardLayer[];
  readonly icing?: readonly HazardLayer[];
}

/** The colors of a symbol of one color. */
export interface SymbolColors {
  readonly lines: string;
  /** Of the edge around the lines, which sets them off from the map. */
  readonly halo: string;
}

/** How the symbols of weather are drawn. */
export interface WeatherSymbolOptions {
  /**
   * The height, and the width of each group, in pixels.
   *
   * @defaultValue 32
   */
  readonly size?: number;
  /** The colors that are not the usual ones. */
  readonly colors?: Partial<SymbolColors>;
}

/** Wind. The properties of METARs, TAFs and PIREPs of `@avwx-ts/geojson` are one. */
export interface WindWeather {
  /** Where it comes from, in degrees from true north. */
  readonly windDirectionDeg?: number;
  /** Whether it comes from changing directions. */
  readonly windIsVariable?: boolean;
  readonly windSpeedKt?: number;
  readonly windGustKt?: number;
}

/** How a wind barb is drawn. */
export interface WindSymbolOptions {
  /**
   * The height and the width in pixels. The barb is a bit less than a third of it long.
   *
   * @defaultValue 160
   */
  readonly size?: number;
  /** The colors that are not the usual ones. */
  readonly colors?: Partial<SymbolColors>;
  /**
   * Whether the place is south of the equator, where barbs are on the other side.
   *
   * @defaultValue false
   */
  readonly isSouthern?: boolean;
}

/**
 * What a station plot shows. The `MetarProperties` and the `TafProperties` of `@avwx-ts/geojson` are
 * one.
 */
export interface StationWeather extends WindWeather {
  readonly stationId?: string;
  readonly temperatureC?: number;
  readonly dewpointC?: number;
  readonly visibilitySm?: number;
  /** Whether the visibility is more than `visibilitySm`. */
  readonly visibilityIsMore?: boolean;
  readonly altimeterInHg?: number;
  /** The codes of the report, such as `-SN BR`. */
  readonly weather?: string;
  /** The layers of clouds. The one that covers most counts. */
  readonly clouds?: readonly { readonly cover?: string }[];
  readonly ceilingFtAgl?: number;
  /** Given when the sky is hidden. */
  readonly verticalVisibilityFt?: number;
  /** Colors the circle. */
  readonly flightCategory?: "VFR" | "MVFR" | "IFR" | "LIFR";
}

/**
 * The units of a station plot, by the names of the Aviation Weather Center:
 *
 * | Units      | Temperature | Visibility | Altimeter      | Ceiling          |
 * | ---------- | ----------- | ---------- | -------------- | ---------------- |
 * | `us`       | Fahrenheit  | Miles      | Inches         | Hundreds of feet |
 * | `aviation` | Celsius     | Miles      | Inches         | Hundreds of feet |
 * | `metric`   | Celsius     | Kilometers | Hectopascals   | Meters           |
 */
export type StationUnits = "us" | "aviation" | "metric";

/** The colors of a station plot. */
export interface StationColors extends SymbolColors {
  readonly text: string;
  readonly VFR: string;
  readonly MVFR: string;
  readonly IFR: string;
  readonly LIFR: string;
}

/** How a station plot is drawn. */
export interface StationSymbolOptions {
  /**
   * The height and the width in pixels.
   *
   * @defaultValue 160, with text of 11 pixels
   */
  readonly size?: number;
  /**
   * The units of the texts.
   *
   * @defaultValue `us`
   */
  readonly units?: StationUnits;
  /** The colors that are not the usual ones. */
  readonly colors?: Partial<StationColors>;
  /**
   * Whether the station is south of the equator, where wind barbs are on the other side.
   *
   * @defaultValue false
   */
  readonly isSouthern?: boolean;
}

/** How to draw an area or a line. It is plain data, for the style of any map. */
export interface AreaStyle {
  /** Of the edge and of the filling, as CSS writes it. */
  readonly color: string;
  /** Of the edge, in pixels. */
  readonly width: number;
  /** The lengths of dashes and gaps in pixels, or none for a solid edge. */
  readonly dashes: readonly number[];
  /** From 0 to 1. It is 0 for what is a line. */
  readonly fillOpacity: number;
  /** A short text for the map, such as `SEV TURB` over `250-390`, with a line break between them. */
  readonly text: string;
  /** What it says, in English. */
  readonly label: string;
}

/** The colors of areas, by the kind of the hazard. */
export interface AreaColors {
  readonly thunderstorm: string;
  /** Of mountain waves too. */
  readonly turbulence: string;
  readonly icing: string;
  readonly freezingLevel: string;
  /** Of low ceilings and visibility. */
  readonly ifr: string;
  readonly mountainObscuration: string;
  readonly windShear: string;
  readonly surfaceWind: string;
  /** Of volcanic ash, and of radioactive clouds. */
  readonly ash: string;
  readonly cyclone: string;
  /** Of storms of dust and of sand. */
  readonly dust: string;
  readonly unknown: string;
}

/** How areas are styled. */
export interface AreaStyleOptions {
  /** The colors that are not the usual ones. */
  readonly colors?: Partial<AreaColors>;
}

/** What the style of a SIGMET depends on. The `SigmetProperties` of `@avwx-ts/geojson` are one. */
export interface SigmetArea {
  /** The code of AWC, such as `TS`, `CONV`, `TURB`, `ICE`, `MTW`, `VA` or `TC`. */
  readonly hazard?: string;
  /** Such as `SEV` or `EMBD`, or the name of a volcano or a cyclone. */
  readonly qualifier?: string;
  readonly baseFtMsl?: number;
  readonly topFtMsl?: number;
  /** Where it moves to: a point of the compass such as `NE`, or degrees such as `60`. */
  readonly movementDirection?: string;
  readonly movementSpeedKt?: number;
  /** `NC`, `INTSF` or `WKN`. */
  readonly change?: string;
}

/** A height in feet above the sea, the surface, or the freezing level. */
export type AreaAltitude = number | "SFC" | "FZL";

/** What the style of a G-AIRMET depends on. The `GairmetProperties` of `@avwx-ts/geojson` are one. */
export interface GairmetArea {
  /** The code of AWC, such as `ICE`, `TURB-HI`, `IFR` or `FZLVL`. */
  readonly hazard?: string;
  readonly severity?: string;
  readonly dueTo?: string;
  readonly baseFtMsl?: AreaAltitude;
  readonly topFtMsl?: AreaAltitude;
  /** The height of a freezing level. */
  readonly levelFtMsl?: AreaAltitude;
  readonly freezingLevelBaseFtMsl?: AreaAltitude;
  readonly freezingLevelTopFtMsl?: AreaAltitude;
}

/**
 * What a symbol or a style of the international charts depends on. The properties of SIGMETs,
 * advisories and significant weather forecasts of `@avwx-ts/geojson` are one.
 */
export interface IcaoWeather {
  /** Such as `TURB`, `ICE`, `CB`, `JETSTREAM`, `TROPOPAUSE`, `VOLCANO`, `VA` or `TC`. */
  readonly hazard?: string;
  /** Such as `SEV` or `ISOL EMBD`, or the name of a volcano or a cyclone. */
  readonly qualifier?: string;
  readonly baseFtMsl?: AreaAltitude;
  readonly topFtMsl?: AreaAltitude;
  /** The height of the tropopause, of a freezing level, or of the strongest wind of a jet stream. */
  readonly levelFtMsl?: AreaAltitude;
  /** Whether it is the highest or the lowest point of the tropopause around it. */
  readonly extreme?: "high" | "low";
  /** Where the wind of a jet stream comes from, in degrees from true north. */
  readonly windDirectionDeg?: number;
  /** Of a jet stream, or at the surface. */
  readonly windSpeedKt?: number;
  /** From where to where the wind of a jet stream has 80 knots. */
  readonly strongWindBaseFtMsl?: number;
  readonly strongWindTopFtMsl?: number;
  /** Whether it is expected, and not observed. */
  readonly isForecast?: boolean;
}

/** How the symbols of the international charts are drawn. */
export interface IcaoSymbolOptions {
  /**
   * The height of a simple symbol in pixels. Others are larger or smaller in proportion.
   *
   * @defaultValue 32
   */
  readonly size?: number;
  /** The colors that are not the usual ones. */
  readonly colors?: Partial<SymbolColors>;
  /**
   * Whether the place is south of the equator, where the pennants of wind are on the other side, and
   * cyclones turn the other way.
   *
   * @defaultValue false
   */
  readonly isSouthern?: boolean;
}

/** How to draw an area or a line of the international charts. */
export interface IcaoAreaStyle extends AreaStyle {
  /**
   * `scalloped` for an edge of small arcs, like the edge of a cloud. `scallopedPath` draws it, since most
   * maps cannot. Without it a plain line still shows the right area.
   */
  readonly edge: "line" | "scalloped";
}

/** How areas of the international charts are styled. */
export interface IcaoStyleOptions {
  /**
   * The one color of all lines, as CSS writes it.
   *
   * @defaultValue Nearly black, as on the charts
   */
  readonly color?: string;
}

/** How a scalloped edge is drawn. */
export interface ScallopOptions {
  /**
   * The width of each arc in pixels.
   *
   * @defaultValue 12
   */
  readonly size?: number;
}
