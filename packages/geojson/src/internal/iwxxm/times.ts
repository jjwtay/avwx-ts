/** Times of GML, as they are written. */
import type {
  AbstractTimeObjectPropertyType,
  TimeInstantPropertyType,
  TimePeriodType,
  TimePositionType,
} from "@avwx-ts/iwxxm";

/** From when until when something is. */
export interface Period {
  readonly from?: string | undefined;
  readonly to?: string | undefined;
}

const textOf = (position: TimePositionType | undefined): string | undefined =>
  position === undefined || position.value === "" ? undefined : position.value;

export const periodOf = (period: TimePeriodType | undefined): Period => ({
  from: textOf(period?.beginPosition ?? period?.begin?.TimeInstant?.timePosition),
  to: textOf(period?.endPosition ?? period?.end?.TimeInstant?.timePosition),
});

/** The moment of a time, or when it begins. */
export function momentOf(time: AbstractTimeObjectPropertyType | undefined): string | undefined {
  const object = time?.AbstractTimeObject;
  if (object?.kind === "TimeInstant") {
    return textOf(object.timePosition);
  }
  return object?.kind === "TimePeriod" ? periodOf(object).from : undefined;
}

export const momentOfInstant = (time: TimeInstantPropertyType | undefined): string | undefined =>
  textOf(time?.TimeInstant?.timePosition);
