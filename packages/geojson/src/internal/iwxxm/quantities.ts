/** Quantities of IWXXM, in the units of the properties. */
import type { Report } from "../collection.js";
import { given } from "./given.js";

/** A number with its unit, or why it is missing. AIXM has the number as text. */
export type Quantity =
  | { readonly uom?: string; readonly value: number | string; readonly nil?: never }
  | { readonly nil: true; readonly nilReason?: string };

const FEET_IN_METER = 1 / 0.3048;

/** How many meters a unit of length has. */
const METERS: Readonly<Record<string, number>> = {
  m: 1,
  M: 1,
  km: 1000,
  KM: 1000,
  "[ft_i]": 0.3048,
  // AWC writes the limits of some SIGMETs so.
  ft_i: 0.3048,
  FT: 0.3048,
  "[nmi_i]": 1852,
  NM: 1852,
  "[mi_i]": 1609.344,
  FL: 30.48,
};

/** How many knots a unit of speed has. */
const KNOTS: Readonly<Record<string, number>> = {
  "[kn_i]": 1,
  "m/s": 3600 / 1852,
  "km/h": 1000 / 1852,
};

const INCHES_OF_MERCURY: Readonly<Record<string, number>> = { hPa: 0.029_529_983 };
const HECTOPASCALS: Readonly<Record<string, number>> = { hPa: 1 };
const DEGREES: Readonly<Record<string, number>> = { deg: 1 };
const CELSIUS: Readonly<Record<string, number>> = { Cel: 1 };

/** How many milligrams per cubic meter a unit of concentration has. */
const MILLIGRAMS_PER_CUBIC_METER: Readonly<Record<string, number>> = {
  "mg/m3": 1,
  "g/m3": 1000,
  "ug/m3": 0.001,
};

/** `value` with `digits` after the point. */
const rounded = (value: number, digits: number): number => Number(value.toFixed(digits));

function converted(
  quantity: Quantity | undefined,
  units: Readonly<Record<string, number>>,
  report: Report,
): number | undefined {
  const known = given(quantity);
  const value = Number(known?.value ?? Number.NaN);
  if (known === undefined || Number.isNaN(value)) {
    return undefined;
  }
  const factor = known.uom === undefined ? undefined : units[known.uom];
  if (factor === undefined) {
    report(
      known.uom === undefined ? "has a value without a unit" : `has the unknown unit ${known.uom}`,
    );
    return undefined;
  }
  return value * factor;
}

const roundedTo =
  (units: Readonly<Record<string, number>>, digits: number, factor = 1) =>
  (quantity: Quantity | undefined, report: Report): number | undefined => {
    const value = converted(quantity, units, report);
    return value === undefined ? undefined : rounded(value * factor, digits);
  };

export const metersOf = roundedTo(METERS, 1);
export const feetOf = roundedTo(METERS, 0, FEET_IN_METER);
export const statuteMilesOf = roundedTo(METERS, 2, 1 / 1609.344);
export const knotsOf = roundedTo(KNOTS, 0);
export const inchesOfMercuryOf = roundedTo(INCHES_OF_MERCURY, 2);
export const hectopascalsOf = roundedTo(HECTOPASCALS, 0);
export const degreesOf = roundedTo(DEGREES, 0);
export const celsiusOf = roundedTo(CELSIUS, 1);
export const milligramsPerCubicMeterOf = roundedTo(MILLIGRAMS_PER_CUBIC_METER, 3);
