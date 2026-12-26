/** Shared public types of @avwx-ts/geojson. The properties are the same for every format. */
import type { FlightCategory } from "@avwx-ts/derive";

/** Something that is not in the result. */
export interface ToGeoJsonReport {
  /** Where it is in the document, such as `data.METAR[0]`. */
  readonly path: string;
  /** What is wrong with it, for people. */
  readonly message: string;
}

/** The options of every function that converts to GeoJSON. */
export interface ToGeoJsonOptions {
  /**
   * Is called for each report that is left out, and for each value that is not known.
   *
   * @defaultValue None: they are left out without a sign.
   */
  readonly onReport?: (report: ToGeoJsonReport) => void;
}

/** A layer of clouds over the ground. */
export interface Clouds {
  /** `FEW`, `SCT`, `BKN`, `OVC`, `OVX` for a hidden sky, or that there are none, such as `CLR`. */
  readonly cover?: string;
  readonly baseFtAgl?: number;
  /** `CB` or `TCU`. */
  readonly type?: string;
}

/** Wind, as observed or forecast. */
export interface Wind {
  /** Where it comes from, in degrees from true north. It is 0 when there is no wind. */
  readonly windDirectionDeg?: number;
  /** Whether it comes from changing directions. Then it has no direction. */
  readonly windIsVariable?: true;
  readonly windSpeedKt?: number;
  readonly windGustKt?: number;
}

/** What METARs, and the periods of TAFs, have of the weather near the ground. */
export interface SurfaceWeather extends Wind {
  /** Calculated from the visibility and the sky; not there when one of them is not known. */
  readonly flightCategory?: FlightCategory;
  /** The lowest layer that covers more than half of the sky; not there when there is none. */
  readonly ceilingFtAgl?: number;
  readonly visibilitySm?: number;
  /** Whether the visibility is more than `visibilitySm`. */
  readonly visibilityIsMore?: true;
  readonly verticalVisibilityFt?: number;
  readonly altimeterInHg?: number;
  /** The weather in the codes of the report, such as `-RA BR`. */
  readonly weather?: string;
  readonly clouds?: readonly Clouds[];
}

/** The properties of a METAR. Its geometry is a point. */
export interface MetarProperties extends SurfaceWeather {
  readonly product: "metar";
  readonly stationId?: string;
  readonly observedAt?: string;
  /** `METAR`, or `SPECI` for one between the regular times. */
  readonly reportType?: string;
  readonly temperatureC?: number;
  readonly dewpointC?: number;
  readonly seaLevelPressureHpa?: number;
  readonly elevationM?: number;
  readonly rawText?: string;
}

/** Wind that changes with the height. */
export interface WindShear {
  readonly heightFtAgl?: number;
  readonly directionDeg?: number;
  readonly speedKt?: number;
}

/** Icing or turbulence that is forecast in a TAF. */
export interface ForecastLayer {
  /** The code of the TAF: a digit. */
  readonly intensity?: string;
  readonly baseFtAgl?: number;
  readonly topFtAgl?: number;
}

/** The properties of one period of a TAF. Its geometry is a point. */
export interface TafProperties extends SurfaceWeather {
  readonly product: "taf";
  readonly stationId?: string;
  readonly issuedAt?: string;
  /** From when the period is valid. */
  readonly validFrom?: string;
  /** Until when the period is valid. */
  readonly validTo?: string;
  /** From when the whole TAF is valid. */
  readonly tafValidFrom?: string;
  /** Until when the whole TAF is valid. */
  readonly tafValidTo?: string;
  /**
   * How the period relates to those before it: `FM`, `BECMG`, `TEMPO` or `PROB`. The first has none.
   * All but `FM` only have what changes.
   */
  readonly change?: string;
  /** When a gradual change, `BECMG`, is complete. */
  readonly changeCompleteAt?: string;
  readonly probabilityPercent?: number;
  readonly windShear?: WindShear;
  readonly turbulence?: readonly ForecastLayer[];
  readonly icing?: readonly ForecastLayer[];
  readonly elevationM?: number;
  /** The text of the whole TAF. */
  readonly rawText?: string;
}

/** A layer that an aircraft reports. */
export interface ReportedLayer {
  readonly baseFtMsl?: number;
  readonly topFtMsl?: number;
}

/** Clouds that an aircraft reports. */
export interface ReportedClouds extends ReportedLayer {
  readonly cover?: string;
}

/** Turbulence that an aircraft reports. */
export interface ReportedTurbulence extends ReportedLayer {
  /** `NEG` for none, or such as `LGT`, `LGT-MOD`, `MOD`, `SEV` or `EXTM`. */
  readonly intensity?: string;
  /** `CAT`, `CHOP`, `LLWS` or `MWAVE`. */
  readonly type?: string;
  /** `ISOL`, `OCNL`, `INT` or `CONT`. */
  readonly frequency?: string;
}

/** Icing that an aircraft reports. */
export interface ReportedIcing extends ReportedLayer {
  /** `NEG` for none, `NEGclr` for none that AWC infers and the pilot has not said, or such as `TRC`, `LGT`, `MOD` or `SEV`. */
  readonly intensity?: string;
  /** `RIME`, `CLEAR` or `MIXED`. */
  readonly type?: string;
}

/** The properties of a report of an aircraft. Its geometry is a point. */
export interface PirepProperties extends Wind {
  readonly product: "pirep";
  readonly observedAt?: string;
  /** `PIREP`, or `AIREP` for one of an airliner over an ocean. */
  readonly reportType?: string;
  readonly isUrgent?: true;
  readonly aircraftType?: string;
  /** Not there when it is not known, as during a climb or a descent. */
  readonly altitudeFtMsl?: number;
  readonly temperatureC?: number;
  readonly visibilitySm?: number;
  readonly weather?: string;
  readonly clouds?: readonly ReportedClouds[];
  readonly turbulence?: readonly ReportedTurbulence[];
  readonly icing?: readonly ReportedIcing[];
  /** Whether AWC says that the position is bad. */
  readonly positionIsDoubtful?: true;
  readonly rawText?: string;
}

/** What SIGMETs and AIRMETs have of a hazard. */
export interface HazardArea {
  /** The flight information region, or the office that issued it. */
  readonly firId?: string;
  readonly firName?: string;
  readonly seriesId?: string;
  readonly validFrom?: string;
  readonly validTo?: string;
  /**
   * When the hazard is expected there. It is only there for where a hazard will be, after a feature
   * for where it is. Only IWXXM has this.
   */
  readonly expectedAt?: string;
  /** Such as `TS`, `CONV` for a convective SIGMET, `TURB`, `ICE`, `MTW`, `VA` or `TC`. */
  readonly hazard?: string;
  /** More about the hazard: `SEV`, `EMBD`, or the name of a volcano or cyclone. */
  readonly qualifier?: string;
  readonly baseFtMsl?: number;
  readonly topFtMsl?: number;
  /**
   * Where it moves to: a point of the compass such as `SW`, or for a convective SIGMET degrees such as
   * `60`.
   */
  readonly movementDirection?: string;
  readonly movementSpeedKt?: number;
  /** `NC` for no change, `INTSF` when it gets stronger, `WKN` when it gets weaker. */
  readonly change?: string;
  /** Not there for IWXXM, which has no raw text. */
  readonly rawText?: string;
}

/**
 * The properties of a SIGMET. Its geometry is an area, several, or a line, and a point for where only
 * the center of a cyclone is known.
 */
export interface SigmetProperties extends HazardArea {
  readonly product: "sigmet";
}

/** The properties of an AIRMET of IWXXM. Its geometry is an area, or several. */
export interface AirmetProperties extends HazardArea, Wind {
  readonly product: "airmet";
  /** The visibility, when it is what the AIRMET is about. */
  readonly visibilitySm?: number;
  /** What makes the visibility bad, such as `BR`. */
  readonly weather?: string;
}

/** A height in feet above the sea, the surface, or the freezing level. */
export type Altitude = number | "SFC" | "FZL";

/** The properties of a G-AIRMET. Its geometry is an area, or a line for a freezing level. */
export interface GairmetProperties {
  readonly product: "gairmet";
  /** `SIERRA`, `TANGO` or `ZULU`. */
  readonly series: string;
  readonly tag?: string;
  readonly issuedAt: string;
  /** The moment that it is a forecast for. */
  readonly validAt: string;
  /** Until when the series that it is in is used. */
  readonly expiresAt: string;
  /** How many hours after `issuedAt` it is for: 0, 3, 6, 9 or 12. */
  readonly forecastHour: number;
  /**
   * `ICE`, `TURB-HI`, `TURB-LO`, `LLWS`, `SFC_WND`, `IFR`, `MT_OBSC`, `FZLVL`, or `M_FZLVL` for several
   * freezing levels.
   */
  readonly hazard?: string;
  /** `MOD` for icing and turbulence. */
  readonly severity?: string;
  readonly dueTo?: string;
  readonly baseFtMsl?: Altitude;
  readonly topFtMsl?: Altitude;
  /** The height of the line of a freezing level. */
  readonly levelFtMsl?: Altitude;
  /** The lowest freezing level in the area, when `baseFtMsl` is `FZL`. */
  readonly freezingLevelBaseFtMsl?: Altitude;
  /** The highest freezing level in the area, when `baseFtMsl` is `FZL`. */
  readonly freezingLevelTopFtMsl?: Altitude;
}

/** The properties of a station. Its geometry is a point. */
export interface StationProperties {
  readonly product: "station";
  readonly stationId: string;
  readonly icaoId?: string;
  readonly iataId?: string;
  readonly wmoId?: string;
  readonly faaId?: string;
  readonly name?: string;
  readonly state?: string;
  readonly country?: string;
  /** What it sends, such as `METAR` and `TAF`. */
  readonly reports?: readonly string[];
  readonly elevationM?: number;
}
