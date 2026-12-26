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
