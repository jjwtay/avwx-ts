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
   * Is called for each report that is left out, and for each value that is not known or
   * is not in the text of its report.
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
  /**
   * The weather in the codes of the report, such as `-RA BR`. Codes that AWC gives and that the raw text
   * does not have are left out.
   */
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
  /** For IWXXM it is only there when the document has it in a comment, as that of AWC. */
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

/** What the features of every advisory of IWXXM have. */
export interface Advisory {
  /** The center that issued it. */
  readonly centerId?: string;
  readonly centerName?: string;
  /** Such as `2026/4`. */
  readonly advisoryNumber?: string;
  readonly issuedAt?: string;
  readonly nextAdvisoryAt?: string;
  readonly remarks?: string;
  /** The moment that the feature is for. The place of a volcano has none. */
  readonly validAt?: string;
  /** Whether it is expected, and not observed. */
  readonly isForecast?: true;
}

/** The properties of an advisory for volcanic ash. Its geometry is an area, or a point for the volcano. */
export interface VolcanicAshAdvisoryProperties extends Advisory {
  readonly product: "volcanic-ash-advisory";
  readonly hazard: "VA" | "VOLCANO";
  /** The name of the volcano, often with its number. */
  readonly qualifier?: string;
  /** The state, or the region. */
  readonly region?: string;
  /** Whether the ash is estimated, and not observed. */
  readonly isEstimated?: true;
  readonly baseFtMsl?: number;
  readonly topFtMsl?: number;
  /** Where it moves to: a point of the compass such as `SW`, or degrees. */
  readonly movementDirection?: string;
  readonly movementSpeedKt?: number;
  /** The height of the volcano. */
  readonly elevationFt?: number;
}

/** What the features of a notice of a volcano observatory and of concentrations of ash have. */
export interface VolcanicFeature {
  /** `VOLCANO` for the point of the volcano, and `VA` for an area of ash. */
  readonly hazard: "VA" | "VOLCANO";
  /** The observatory or the center that issued it. */
  readonly centerId?: string;
  readonly centerName?: string;
  readonly issuedAt?: string;
  /** The moment that the feature is for. */
  readonly validAt?: string;
  readonly remarks?: string;
  /** The name of the volcano. */
  readonly qualifier?: string;
  /** The number of the volcano in the list of IAVCEI, such as `300130`. */
  readonly volcanoNumber?: string;
  /** The height of the volcano. */
  readonly elevationFt?: number;
  /** How high the ash over the volcano goes. An area of ash has `topFtMsl` instead. */
  readonly ashTopFtMsl?: number;
  /** Whether it is ash that had fallen, and that the wind lifts again. */
  readonly isResuspended?: true;
  readonly baseFtMsl?: number;
  /** The top of an area of ash. For ash that the wind lifts again it can be the mean height. */
  readonly topFtMsl?: number;
}

/**
 * The properties of a notice of a volcano observatory (VONA). Its geometry is a point for the volcano, or
 * an area for ash that the wind lifts again.
 */
export interface VolcanoObservatoryNoticeProperties extends VolcanicFeature {
  readonly product: "volcano-observatory-notice";
  /** Such as `2026/7`. */
  readonly noticeNumber?: string;
  /** The state, or the region. */
  readonly region?: string;
  /** The aviation color code: `GREEN`, `YELLOW`, `ORANGE`, `RED` or `UNASSIGNED`. */
  readonly colorCode?: string;
  /** The color code before this notice. */
  readonly previousColorCode?: string;
  /** `DECREASED_ACTIVITY`, `HEIGHTENED_UNREST`, `ERUPTION_ONGOING` or `ERUPTION_OCCURRED`. */
  readonly activity?: string;
  readonly eruptionFrom?: string;
  readonly eruptionTo?: string;
  /** When the volcano last emitted ash. */
  readonly lastAshAt?: string;
  /** Who or what measured `ashTopFtMsl`, such as `RADAR`. */
  readonly ashHeightSource?: string;
  /** Where the ash moves to: a point of the compass such as `SW`, `VERTICAL`, or `OBSCURED`. */
  readonly ashMovementDirection?: string;
  /** How to reach the observatory. */
  readonly contact?: string;
  /** When the next notice comes, as text. */
  readonly nextNotice?: string;
}

/**
 * The properties of quantitative information on concentrations of volcanic ash (QVA). Its geometry is an
 * area, or a point for the volcano.
 */
export interface VolcanicAshConcentrationProperties extends VolcanicFeature {
  readonly product: "volcanic-ash-concentration";
  /**
   * How much ash there is at least, in milligrams per cubic meter: 0.2, 2, 5 or 10. An area with a higher
   * value is in those with lower ones.
   */
  readonly minConcentrationMgM3?: number;
  /** The moment that the calculation starts from. */
  readonly baseTime?: string;
  /** Whether it is expected, and not observed. */
  readonly isForecast?: true;
}

/**
 * The properties of an advisory for a tropical cyclone. Its geometry is a point for the center, or an
 * area for the cumulonimbus around it.
 */
export interface TropicalCycloneAdvisoryProperties extends Advisory {
  readonly product: "tropical-cyclone-advisory";
  readonly hazard: "TC" | "CB";
  /** The name of the cyclone, for its center only: that of clouds is how many there are. */
  readonly qualifier?: string;
  /** The name of the cyclone, for its center and its clouds. */
  readonly cycloneName?: string;
  readonly baseFtMsl?: number;
  readonly topFtMsl?: number;
  /** Where it moves to: a point of the compass such as `SW`, or degrees. */
  readonly movementDirection?: string;
  /** It is 0 when the cyclone does not move. */
  readonly movementSpeedKt?: number;
  /** `NC` for no change, `INTSF` when it gets stronger, `WKN` when it gets weaker. */
  readonly change?: string;
  readonly centralPressureHpa?: number;
  /** The strongest wind at the surface, as the mean of 10 minutes. */
  readonly windSpeedKt?: number;
}

/** The properties of an advisory for space weather. Its geometry is an area, which can go around the earth. */
export interface SpaceWeatherAdvisoryProperties extends Advisory {
  readonly product: "space-weather-advisory";
  /** The effects as the text of an advisory has them, such as `HF COM AND GNSS`. */
  readonly hazard?: string;
  /** `MOD` or `SEV`. */
  readonly qualifier: string;
  /** `HF_COM`, `SATCOM`, `GNSS` or `RADIATION`. */
  readonly effects?: readonly string[];
  /** Such as `HNH` for the high latitudes of the northern hemisphere, or `DAYSIDE`. */
  readonly regions?: readonly string[];
  readonly baseFtMsl?: number;
  readonly topFtMsl?: number;
}

/**
 * The properties of a significant weather forecast (SIGWX). Its geometry is an area, a line for the axis
 * of a jet stream, or a point for the wind on it and for places.
 */
export interface SignificantWeatherProperties {
  readonly product: "significant-weather";
  /** `London` or `Washington`. */
  readonly centerName?: string;
  /** Names the phenomenon. The wind of a jet stream has that of its axis. */
  readonly featureId?: string;
  readonly issuedAt?: string;
  /** The moment of the data that it is calculated from. */
  readonly baseTime?: string;
  /** The moment that it is a forecast for. */
  readonly validAt?: string;
  /**
   * `TURB`, `ICE`, `CB` or another type of clouds, `CLOUD` without a type, `JETSTREAM`, `TROPOPAUSE`,
   * `VOLCANO`, `TC`, `SS`, `RDOACT CLD`, or another phenomenon by its code of WMO.
   */
  readonly hazard?: string;
  /** Such as `MOD` or `SEV`, `ISOL EMBD` for clouds, or the name of a volcano, a cyclone or a site. */
  readonly qualifier?: string;
  /** Not there when it is below what the forecast is for. */
  readonly baseFtMsl?: number;
  /** Not there when it is above what the forecast is for. */
  readonly topFtMsl?: number;
  /** The height of the tropopause, or of the strongest wind of a jet stream. */
  readonly levelFtMsl?: number;
  /** Where the wind of a jet stream comes from, in degrees from true north, by the way of its axis. */
  readonly windDirectionDeg?: number;
  readonly windSpeedKt?: number;
  /** From where on the wind of a jet stream has 80 knots. It is given for 120 knots and more. */
  readonly strongWindBaseFtMsl?: number;
  readonly strongWindTopFtMsl?: number;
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
