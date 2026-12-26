import type {
  HazardLayer,
  MapSymbol,
  PirepColors,
  PirepSymbolOptions,
  PirepWeather,
} from "../types.js";
import type { Glyph } from "./glyph.js";
import { ICING, UNKNOWN_ICING } from "./icing.js";
import { imageOf } from "./image.js";
import { TURBULENCE, UNKNOWN_TURBULENCE, WIND_SHEAR } from "./turbulence.js";

/** Dark enough for lines on a light map, and with their halo on a dark one. */
const COLORS: PirepColors = {
  none: "#1d4ed8",
  light: "#15803d",
  moderate: "#d97706",
  severe: "#b91c1c",
  extreme: "#c026d3",
  unknown: "#525252",
  aircraft: "#404040",
  halo: "#ffffff",
};

const AIRCRAFT: Glyph = {
  id: "AIRCRAFT",
  label: "aircraft report",
  color: "aircraft",
  lines: "M16 6V25M6 17 16 12 26 17M12 26 16 23 20 26",
};

const SHEAR = "LLWS";

/** The code that AWC uses for no icing in clear air. */
const SAME_AS: Readonly<Partial<Record<string, string>>> = { NEGclr: "NEG" };

/**
 * The strongest of `layers`. One whose intensity is not known is stronger than none, since something
 * was reported, and weaker than all others, since they say more.
 */
function strongest(
  layers: readonly HazardLayer[],
  glyphs: ReadonlyMap<string, Glyph>,
  unknown: Glyph,
): readonly Glyph[] {
  const [none, ...others] = glyphs.values();
  const order = [none, unknown, ...others];
  const reported = new Set(
    layers.map(({ intensity = "" }) => {
      const code = Object.hasOwn(SAME_AS, intensity) ? SAME_AS[intensity] : intensity;
      return glyphs.get(code ?? "") ?? unknown;
    }),
  );
  const found = order.findLast((glyph) => glyph !== undefined && reported.has(glyph));
  return found === undefined ? [] : [found];
}

/**
 * Draws what an aircraft reports: turbulence, low-level wind shear and icing, next to each other, each
 * with its strongest layer. A report of none of them is an aircraft.
 *
 * The shapes and colors follow the convention of the Aviation Weather Center. The color is never the
 * only sign of the intensity.
 *
 * @param report - The turbulence and the icing, such as the properties of a feature of
 * `pirepsToGeoJson`.
 * @param options - The size and the colors.
 * @returns The image, and what a map needs to place it and to keep it.
 *
 * @example
 * ```ts
 * import { pirepSymbol } from "@avwx-ts/symbols";
 *
 * const { svg, label } = pirepSymbol({ icing: [{ intensity: "MOD", type: "RIME" }] });
 * label; // "Moderate icing"
 * ```
 */
export function pirepSymbol(
  { turbulence = [], icing = [] }: PirepWeather,
  { size = 32, colors = {} }: PirepSymbolOptions = {},
): MapSymbol {
  const hasShear = turbulence.some(({ type }) => type === SHEAR);
  // Wind shear without an intensity says nothing of turbulence.
  const rough = turbulence.filter(
    ({ type, intensity }) => type !== SHEAR || intensity !== undefined,
  );
  const glyphs = [
    ...strongest(rough, TURBULENCE, UNKNOWN_TURBULENCE),
    ...(hasShear ? [WIND_SHEAR] : []),
    ...strongest(icing, ICING, UNKNOWN_ICING),
  ];
  return imageOf(glyphs.length === 0 ? [AIRCRAFT] : glyphs, size, { ...COLORS, ...colors }, colors);
}
