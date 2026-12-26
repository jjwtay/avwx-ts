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
