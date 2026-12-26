import type { Response, Station } from "@avwx-ts/awc/station";
import type { FeatureCollection, Point } from "geojson";

import type { StationProperties, ToGeoJsonOptions } from "../../types.js";
import { collectionOf, featuresOf } from "../collection.js";
import { defined, filled, some } from "../defined.js";
import { elevationOf, pointOf } from "./point.js";

/** The point of a station. AWC leaves out a zero, so one coordinate that is missing is 0. */
function stationPoint({ latitude, longitude }: Station): Point | undefined {
  return latitude === undefined && longitude === undefined
    ? undefined
    : pointOf({ latitude: latitude ?? 0, longitude: longitude ?? 0 });
}

/**
 * Converts stations to a point each. When only the latitude or only the longitude is missing it is
 * taken as 0, since AWC leaves out zeros here: Greenwich has no longitude.
 *
 * @param response - What `parseStations` of `@avwx-ts/awc-parser/station` gives.
 * @param options - What happens with stations that are left out.
 * @returns The features, in the order of the document. One without both coordinates is left out.
 */
export function stationsToGeoJson(
  response: Response,
  options: ToGeoJsonOptions = {},
): FeatureCollection<Point, StationProperties> {
  return collectionOf(response.data.Station, "data.Station", options, (station, report) => {
    const { kind: _kind, ...types } = station.site_type ?? { kind: "site_type" };
    const properties: StationProperties = defined({
      product: "station" as const,
      stationId: station.station_id,
      icaoId: filled(station.icao_id),
      iataId: filled(station.iata_id),
      wmoId: filled(station.wmo_id),
      faaId: filled(station.faa_id),
      name: station.site === "UNK" ? undefined : filled(station.site),
      state: filled(station.state),
      country: filled(station.country),
      reports: some(Object.keys(types)),
      elevationM: elevationOf(station),
    });
    return featuresOf(stationPoint(station), properties, report);
  });
}
