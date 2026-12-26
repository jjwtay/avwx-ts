import type { AreaAltitude } from "../types.js";

/** The heights between which something is. One that is not known is missing. */
export interface AltitudeRange {
  readonly base?: AreaAltitude | undefined;
  readonly top?: AreaAltitude | undefined;
}

const isSurface = (altitude: AreaAltitude): boolean => altitude === 0 || altitude === "SFC";

/** In hundreds of feet with three digits, such as `080`, or `SFC` or `FZL`. */
export function altitudeText(altitude: AreaAltitude): string {
  if (isSurface(altitude)) {
    return "SFC";
  }
  return typeof altitude === "number"
    ? String(Math.round(altitude / 100)).padStart(3, "0")
    : altitude;
}

/** Such as `250-390`, `TOP 450` or `ABV 240`, or `undefined` when nothing is known. */
export function rangeText({ base, top }: AltitudeRange): string | undefined {
  if (base === undefined) {
    return top === undefined ? undefined : `TOP ${altitudeText(top)}`;
  }
  return top === undefined
    ? `ABV ${altitudeText(base)}`
    : `${altitudeText(base)}-${altitudeText(top)}`;
}

const inFeet = (feet: number): string => feet.toLocaleString("en-US");

/** In English, such as `8,000 ft`. */
export function altitudeLabel(altitude: AreaAltitude): string {
  if (isSurface(altitude)) {
    return "surface";
  }
  return typeof altitude === "number" ? `${inFeet(altitude)} ft` : "freezing level";
}

/** In English, such as `25,000 to 39,000 ft`. `freezing` is where the freezing level is. */
export function rangeLabel(
  { base, top }: AltitudeRange,
  freezing: AltitudeRange = {},
): string | undefined {
  if (base === undefined) {
    return top === undefined ? undefined : `up to ${altitudeLabel(top)}`;
  }
  const level = base === "FZL" ? rangeLabel(freezing) : undefined;
  const from = `${altitudeLabel(base)}${level === undefined ? "" : ` (${level})`}`;
  if (top === undefined) {
    return `above ${from}`;
  }
  const isPlain = typeof base === "number" && base !== 0 && typeof top === "number";
  return `${isPlain ? inFeet(base) : from} to ${altitudeLabel(top)}`;
}
