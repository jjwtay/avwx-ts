/** Shared public types of @avwx-ts/request. */

/** The products that have a cache file. */
export type Product = "metar" | "taf" | "pirep" | "sigmet" | "gairmet" | "station";

/** A box in degrees. */
export interface Box {
  readonly west: number;
  readonly south: number;
  readonly east: number;
  readonly north: number;
}

/** What every request can have. */
export interface RequestOptions {
  /**
   * The server, for one that passes requests on. A web page needs one, since AWC does not allow
   * requests from other sites. What it has in its path is kept, and it can be relative.
   *
   * @defaultValue `"https://aviationweather.gov"`
   */
  readonly base?: string | { readonly href: string };
}

/** Which places a request is about: some by name, or all in a box. */
export type Places =
  | {
      /** ICAO codes such as `KJFK`, or a state of the United States such as `@WA`. */
      readonly ids: readonly string[];
      readonly box?: never;
    }
  | { readonly box: Box; readonly ids?: never };

/** A request that can be about another time than now. AWC has the last 30 days. */
export interface TimeOptions extends RequestOptions {
  /** @defaultValue Now. */
  readonly date?: Date;
}

/** The options of {@link getMetarUrl}. */
export type GetMetarOptions = Places &
  TimeOptions & {
    /**
     * How many hours to look back.
     *
     * @defaultValue None: AWC gives the latest METAR of each station.
     */
    readonly hours?: number;
  };

/** The options of {@link getTafUrl}. */
export type GetTafOptions = Places &
  TimeOptions & {
    /**
     * Whether `date` is a time at which the TAF is valid, or was issued.
     *
     * @defaultValue `"valid"`
     */
    readonly time?: "valid" | "issue";
  };

/** The options of {@link getPirepUrl}. */
export type GetPirepOptions = (
  | { readonly box: Box; readonly id?: never; readonly distance?: never }
  | {
      /** The ICAO code of the airport to search around. */
      readonly id: string;
      /** How far from the airport to search. AWC does not document the unit. */
      readonly distance: number;
      readonly box?: never;
    }
) &
  TimeOptions & {
    /** How many hours to look back. */
    readonly age?: number;
    /** The least intensity of icing or turbulence. */
    readonly intensity?: "lgt" | "mod" | "sev";
  };

/** The options of {@link getSigmetUrl}. */
export interface GetSigmetOptions extends TimeOptions {
  /** @defaultValue All hazards. */
  readonly hazard?: "ts" | "conv" | "turb" | "mtw" | "ice" | "ds" | "ss" | "tc" | "va";
}

/** The options of {@link getGairmetUrl}. */
export interface GetGairmetOptions extends TimeOptions {
  /** @defaultValue All products. */
  readonly product?: "sierra" | "tango" | "zulu";
  /** @defaultValue All hazards. */
  readonly hazard?:
    | "turb-hi"
    | "turb-lo"
    | "llws"
    | "sfc-wind"
    | "ifr"
    | "mtn-obs"
    | "ice"
    | "fzlvl";
  /** @defaultValue All hours of the forecast. */
  readonly forecastHour?: 0 | 3 | 6 | 9 | 12;
}

/** The options of {@link getStationUrl}. */
export type GetStationOptions = Places & RequestOptions;
