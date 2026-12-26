import type { AreaStyle, AreaStyleOptions, GairmetArea, SigmetArea } from "../types.js";
import { altitudeLabel, altitudeText, rangeLabel, rangeText } from "./altitudes.js";
import { AREA_COLORS, type Hazard, HAZARDS, qualifierLabel } from "./hazards.js";

const CHANGES: ReadonlyMap<string | undefined, string> = new Map([
  ["NC", "no change"],
  ["INTSF", "intensifying"],
  ["WKN", "weakening"],
]);

const isGiven = (part: string | undefined): part is string => part !== undefined && part !== "";

const joined = (parts: readonly (string | undefined)[], separator: string): string =>
  parts.filter(isGiven).join(separator);

/** The hazard in the short text and in English. */
function namesOf(
  code: string | undefined,
  qualifier: string | undefined,
  hazard: Hazard | undefined,
): { readonly text: string; readonly label: string } {
  if (hazard === undefined) {
    const text = joined([qualifier, code], " ");
    return { text: text === "" ? "?" : text, label: joined(["unknown hazard", text], ", ") };
  }
  const short = hazard.text ?? code;
  if (hazard.isNamed) {
    return {
      text: joined([short, qualifier], "\n"),
      label: joined([hazard.label, qualifier], ", "),
    };
  }
  const how = qualifier === undefined ? undefined : qualifierLabel(qualifier);
  return { text: joined([qualifier, short], " "), label: joined([how, hazard.label], " ") };
}

function movementOf({ movementDirection, movementSpeedKt }: SigmetArea): string | undefined {
  if (movementSpeedKt === 0) {
    return "stationary";
  }
  const speed = movementSpeedKt === undefined ? undefined : `at ${movementSpeedKt} kt`;
  // AWC has the direction that it moves to: 60 for `MOV FROM 240`.
  const direction = /^\d+$/.test(movementDirection ?? "")
    ? `toward ${movementDirection}°`
    : movementDirection;
  const how = joined([direction, speed], " ");
  return how === "" ? undefined : `moving ${how}`;
}

/**
 * Gives the style of a SIGMET: a solid edge in the color of its hazard, and a light filling.
 *
 * @param sigmet - The hazard, its height and its movement, such as the properties of a feature of
 * `sigmetsToGeoJson`.
 * @param options - The colors.
 * @returns The style, as plain data. A hazard that is not known is gray, and in the text.
 *
 * @example
 * ```ts
 * import { sigmetStyle } from "@avwx-ts/symbols";
 *
 * const { color, text } = sigmetStyle({ hazard: "TS", qualifier: "EMBD", topFtMsl: 45000 });
 * text; // "EMBD TS\nTOP 450"
 * ```
 */
export function sigmetStyle(sigmet: SigmetArea, { colors = {} }: AreaStyleOptions = {}): AreaStyle {
  const { hazard: code, qualifier, baseFtMsl: base, topFtMsl: top, change } = sigmet;
  const hazard = HAZARDS.get(code);
  const names = namesOf(code, qualifier, hazard);
  const range = { base, top };
  return {
    color: { ...AREA_COLORS, ...colors }[hazard?.color ?? "unknown"],
    width: 3,
    dashes: [],
    fillOpacity: 0.2,
    text: joined([names.text, rangeText(range)], "\n"),
    label: joined(
      ["SIGMET", names.label, rangeLabel(range), movementOf(sigmet), CHANGES.get(change) ?? change],
      ", ",
    ),
  };
}

/**
 * Gives the style of a G-AIRMET: a dashed edge in the color of its hazard, and a lighter filling than
 * that of a SIGMET, which is more severe. A freezing level has no filling, and its height as text.
 *
 * @param gairmet - The hazard and its height, such as the properties of a feature of
 * `gairmetsToGeoJson`.
 * @param options - The colors.
 * @returns The style, as plain data. A hazard that is not known is gray, and in the text.
 */
export function gairmetStyle(
  gairmet: GairmetArea,
  { colors = {} }: AreaStyleOptions = {},
): AreaStyle {
  const { hazard: code, severity, dueTo, levelFtMsl: level } = gairmet;
  const hazard = HAZARDS.get(code);
  const names = namesOf(code, severity, hazard);
  const range = { base: gairmet.baseFtMsl, top: gairmet.topFtMsl };
  const freezing = { base: gairmet.freezingLevelBaseFtMsl, top: gairmet.freezingLevelTopFtMsl };
  const isLevel = code === "FZLVL";
  return {
    color: { ...AREA_COLORS, ...colors }[hazard?.color ?? "unknown"],
    width: 2,
    dashes: isLevel ? [2, 4] : [8, 4],
    fillOpacity: isLevel ? 0 : 0.1,
    text:
      isLevel && level !== undefined
        ? altitudeText(level)
        : joined([names.text, rangeText(range)], "\n"),
    label: joined(
      [
        "G-AIRMET",
        names.label,
        level === undefined ? undefined : altitudeLabel(level),
        rangeLabel(range, freezing),
        dueTo,
      ],
      ", ",
    ),
  };
}
