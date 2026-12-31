import type { Response, SIGMET } from "@avwx-ts/awc/sigmet";
import type {
  FeatureCollection,
  LineString,
  MultiLineString,
  MultiPolygon,
  Polygon,
} from "geojson";

import type { SigmetProperties, ToGeoJsonOptions } from "../../types.js";
import { collectionOf, featuresOf } from "../collection.js";
import { defined, filled } from "../defined.js";
import { lineOf } from "../lines.js";
import { polygonOf } from "../polygons.js";
import { positionsOf } from "./point.js";

type SigmetGeometry = Polygon | MultiPolygon | LineString | MultiLineString;

function geometryOf({ area, multiarea, line }: SIGMET): SigmetGeometry | undefined {
  const areas = multiarea?.area ?? (area === undefined ? [] : [area]);
  return areas.length === 0 && line !== undefined
    ? lineOf(positionsOf(line))
    : polygonOf(areas.map((points) => [positionsOf(points)]));
}

/**
 * Converts SIGMETs to an area each. One that crosses the antimeridian becomes a `MultiPolygon`
 * with a part on each side, as GeoJSON wants it.
 *
 * @param response - What `parseSigmets` of `@avwx-ts/awc-parser/sigmet` gives.
 * @param options - What happens with SIGMETs that are left out.
 * @returns The features, in the order of the document. One without an area or a line is left out.
 */
export function sigmetsToGeoJson(
  response: Response,
  options: ToGeoJsonOptions = {},
): FeatureCollection<SigmetGeometry, SigmetProperties> {
  return collectionOf(response.data.SIGMET, "data.SIGMET", options, (sigmet, report) => {
    const properties: SigmetProperties = defined({
      product: "sigmet" as const,
      firId: sigmet.fir,
      firName: sigmet.fir_name,
      seriesId: sigmet.series_id,
      validFrom: sigmet.valid_time_from,
      validTo: sigmet.valid_time_to,
      hazard: filled(sigmet.hazard?.type),
      qualifier: filled(sigmet.hazard?.qualifier),
      baseFtMsl: sigmet.altitude?.base_ft_msl,
      topFtMsl: sigmet.altitude?.top_ft_msl,
      movementDirection: filled(sigmet.movement_dir),
      movementSpeedKt: sigmet.movement_spd_kt,
      change: filled(sigmet.change),
      rawText: sigmet.raw_text,
    });
    return featuresOf(geometryOf(sigmet), properties, report);
  });
}
