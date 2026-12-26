/** Shared public types of @avwx-ts/symbols. */

/** An image for a place on a map. */
export interface MapSymbol {
  /** The image, a whole SVG document. */
  readonly svg: string;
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
