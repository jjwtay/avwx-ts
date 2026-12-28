/** Shared public types of @avwx-ts/derive. */

/** A layer of clouds. */
export interface CloudLayer {
  /** How much of the sky it covers, such as `FEW`, `SCT`, `BKN`, `OVC`, or `OVX` for a hidden sky. */
  readonly cover?: string;
  /** How high it starts, in feet above the ground. */
  readonly baseFtAgl?: number;
}

/** The sky, from an observation or a forecast. */
export interface Sky {
  /** The layers of clouds, or one that says that there are none, such as `CLR`. */
  readonly clouds?: readonly CloudLayer[];
  /** How far one can see upwards in feet, when the sky is hidden. */
  readonly verticalVisibilityFt?: number;
}

/** What the flight category depends on. */
export interface Conditions extends Sky {
  /** The visibility in statute miles. */
  readonly visibilitySm?: number;
}

/** The category of the National Weather Service for how the weather limits flying by sight. */
export type FlightCategory = "VFR" | "MVFR" | "IFR" | "LIFR";

/** What the relative humidity depends on. */
export interface AirMoisture {
  readonly temperatureC?: number;
  /** The dew point in degrees Celsius. */
  readonly dewpointC?: number;
}

/** Wind at the surface. The properties of METARs and TAFs of `@avwx-ts/geojson` are one. */
export interface SurfaceWind {
  /** Where it comes from, in degrees from true north. */
  readonly windDirectionDeg?: number;
  /** Whether it comes from changing directions. */
  readonly windIsVariable?: boolean;
  readonly windSpeedKt?: number;
  readonly windGustKt?: number;
}

/** The direction of a runway. */
export interface RunwayDirection {
  /**
   * Where one heads when landing or taking off, in degrees from true north. The number of the runway is
   * not that: it is magnetic, and in tens of degrees.
   */
  readonly headingTrueDeg: number;
}

/** Wind along and across a runway. */
export interface RunwayWind {
  /** From ahead. It is negative for a tailwind. */
  readonly headwindKt: number;
  /** From the right. It is negative from the left. */
  readonly crosswindKt: number;
  /** As `headwindKt`, in gusts. Not there without gusts. */
  readonly headwindGustKt?: number;
  /** As `crosswindKt`, in gusts. Not there without gusts. */
  readonly crosswindGustKt?: number;
}
