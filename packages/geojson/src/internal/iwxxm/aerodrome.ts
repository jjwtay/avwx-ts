import type { AirportHeliportPropertyTypeType } from "@avwx-ts/iwxxm";
import type { Point } from "geojson";

import type { Report } from "../collection.js";
import { given } from "./given.js";
import { positionsIn } from "./positions.js";
import { metersOf } from "./quantities.js";

/** What a report has of its airport. */
interface Aerodrome {
  readonly stationId?: string | undefined;
  readonly elevationM?: number | undefined;
  readonly point?: Point | undefined;
}

export function aerodromeOf(
  { AirportHeliport: airport }: AirportHeliportPropertyTypeType,
  report: Report,
): Aerodrome {
  const slice = airport?.timeSlice[0]?.AirportHeliportTimeSlice;
  const place = given(slice?.ARP)?.ElevatedPoint;
  const [position] = positionsIn(place?.pos?.value);
  return {
    stationId: given(slice?.locationIndicatorICAO)?.value ?? given(slice?.designator)?.value,
    elevationM: metersOf(given(place?.elevation), report),
    point: position && { type: "Point", coordinates: position },
  };
}
