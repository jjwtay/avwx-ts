import type { StationUnits, StationWeather } from "../types.js";

const KM_PER_MILE = 1.609344;
const HPA_PER_INHG = 33.8639;
const M_PER_FT = 0.3048;

const FRACTIONS: ReadonlyMap<number, string> = new Map([
  [0.125, "⅛"],
  [0.25, "¼"],
  [0.375, "⅜"],
  [0.5, "½"],
  [0.625, "⅝"],
  [0.75, "¾"],
  [0.875, "⅞"],
]);

/** Without the minus that `toFixed` and `String` give some zeros. */
const whole = (value: number): string => String(Math.round(value) || 0);

export function temperatureText(celsius: number, units: StationUnits): string {
  return whole(units === "us" ? celsius * 1.8 + 32 : celsius);
}

/** With two digits below a tenth, one below ten, and none for whole numbers. */
function shortNumber(value: number): string {
  const digits = value < 0.1 ? 2 : 1;
  return String(Number(value.toFixed(value >= 10 ? 0 : digits)));
}

/** In miles with fractions, as METARs have it, or in kilometers. */
export function visibilityText(
  { visibilitySm: miles = 0, visibilityIsMore }: StationWeather,
  units: StationUnits,
): string {
  const more = visibilityIsMore ? "+" : "";
  if (units === "metric") {
    return `${shortNumber(miles * KM_PER_MILE)}${more}`;
  }
  const fraction = FRACTIONS.get(miles % 1);
  const text =
    fraction === undefined
      ? shortNumber(miles)
      : `${miles < 1 ? "" : Math.floor(miles)}${fraction}`;
  return `${text}${more}`;
}

/** The last three digits: of hundredths of an inch, or of hectopascals. */
export function altimeterText(inHg: number, units: StationUnits): string {
  const value = units === "metric" ? inHg * HPA_PER_INHG : inHg * 100;
  return whole(value).slice(-3);
}

/** In hundreds of feet with three digits, as METARs have it, or in meters. */
export function ceilingText(feet: number, units: StationUnits): string {
  return units === "metric"
    ? String(Math.round((feet * M_PER_FT) / 10) * 10)
    : whole(feet / 100).padStart(3, "0");
}
