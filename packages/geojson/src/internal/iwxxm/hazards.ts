/** What SIGMETs and AIRMETs have in common. */
import type { AIRMET, SIGMET, TropicalCycloneSIGMET, VolcanicAshSIGMET } from "@avwx-ts/iwxxm";

import type { HazardArea } from "../../types.js";
import type { Report } from "../collection.js";
import { some } from "../defined.js";
import { codeOf, given } from "./given.js";
import { degreesOf, knotsOf, type Quantity } from "./quantities.js";
import { periodOf } from "./times.js";

/** What goes before a hazard in its code, such as `EMBD_TS`. */
const QUALIFIERS: ReadonlySet<string> = new Set([
  "BKN",
  "EMBD",
  "FRQ",
  "HVY",
  "ISOL",
  "MOD",
  "OBSC",
  "OCNL",
  "OVC",
  "SEV",
  "SQL",
]);

/** The codes that are not a qualifier and a hazard, by those of AWC. */
const HAZARDS: Readonly<Record<string, Pick<HazardArea, "hazard" | "qualifier">>> = {
  RDOACT_CLD: { hazard: "RDOACT CLD" },
  SEV_ICE_FZRA: { hazard: "ICE", qualifier: "SEV FZRA" },
  SFC_WIND: { hazard: "SFC_WND" },
};

/** How something changes, by its code. */
export const CHANGES: Readonly<Record<string, string>> = {
  NO_CHANGE: "NC",
  INTENSIFY: "INTSF",
  WEAKEN: "WKN",
};

const COMPASS = "N NNE NE ENE E ESE SE SSE S SSW SW WSW W WNW NW NNW".split(" ");

/** The hazard of a code of WMO. */
function hazardOf(code: string | undefined): Pick<HazardArea, "hazard" | "qualifier"> {
  if (code === undefined) {
    return {};
  }
  const [qualifier = "", ...hazard] = code.split("_");
  return (
    HAZARDS[code] ??
    (hazard.length > 0 && QUALIFIERS.has(qualifier)
      ? { hazard: hazard.join("_"), qualifier }
      : { hazard: code })
  );
}

/** A direction as a point of the compass, or in degrees when it is between them. AWC leaves out the half degrees. */
export function directionOf(degrees: number | undefined): string | undefined {
  if (degrees === undefined) {
    return undefined;
  }
  const point = Math.round(degrees / 22.5);
  return Math.abs(degrees - point * 22.5) < 1 ? COMPASS[point % 16] : String(degrees);
}

/** What a report says of all its areas. */
export function hazardOfReport(
  report: AIRMET | SIGMET | TropicalCycloneSIGMET | VolcanicAshSIGMET,
  name?: string,
) {
  const region = report.issuingAirTrafficServicesRegion?.Airspace?.timeSlice[0]?.AirspaceTimeSlice;
  const [unit, office] = [
    report.issuingAirTrafficServicesUnit,
    report.originatingMeteorologicalWatchOffice,
  ].map((property) => property?.Unit?.timeSlice[0]?.UnitTimeSlice);
  const issuer = [region, unit, office].find((slice) => given(slice?.designator) !== undefined);
  const { from, to } = periodOf(report.validPeriod.TimePeriod);
  const { hazard, qualifier } = hazardOf(codeOf(report.phenomenon));
  return {
    firId: given(issuer?.designator)?.value,
    firName: given(issuer?.name)?.value,
    seriesId: given(report.sequenceNumber)?.value,
    validFrom: from,
    validTo: to,
    hazard,
    qualifier: some([qualifier ?? [], name ?? []].flat())?.join(" "),
  };
}

/** How an area moves and changes. */
export function movementOf(
  condition: {
    readonly intensityChange?: string;
    readonly directionOfMotion?: Quantity;
    readonly speedOfMotion?: Quantity;
  },
  report: Report,
) {
  return {
    movementDirection: directionOf(degreesOf(condition.directionOfMotion, report)),
    movementSpeedKt: knotsOf(condition.speedOfMotion, report),
    change: CHANGES[condition.intensityChange ?? ""],
  };
}
