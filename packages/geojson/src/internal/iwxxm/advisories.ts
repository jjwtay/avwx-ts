/** What the advisories have in common. */
import type {
  SpaceWeatherAdvisory,
  TropicalCycloneAdvisory,
  UnitPropertyTypeType,
  VolcanicAshAdvisory,
} from "@avwx-ts/iwxxm";

import { filled } from "../defined.js";
import { given } from "./given.js";
import { momentOfInstant } from "./times.js";

/** What an advisory says of all its features. */
export function ofAdvisory(
  advisory: SpaceWeatherAdvisory | TropicalCycloneAdvisory | VolcanicAshAdvisory,
  center: UnitPropertyTypeType,
) {
  const unit = center.Unit?.timeSlice[0]?.UnitTimeSlice;
  return {
    centerId: given(unit?.designator)?.value,
    centerName: given(unit?.name)?.value,
    advisoryNumber: given(advisory.advisoryNumber)?.value,
    issuedAt: momentOfInstant(advisory.issueTime),
    nextAdvisoryAt: momentOfInstant(advisory.nextAdvisoryTime),
    remarks: filled(given(advisory.remarks)?.value),
  };
}

/** `true`, or `undefined` so that the property is left out. */
export const isTrue = (value: boolean | undefined): true | undefined => value || undefined;
