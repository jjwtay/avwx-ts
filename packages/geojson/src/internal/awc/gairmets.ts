import type { GAIRMET, Response } from "@avwx-ts/awc/gairmet";
import type {
  FeatureCollection,
  LineString,
  MultiLineString,
  MultiPolygon,
  Polygon,
} from "geojson";

import type { Altitude, GairmetProperties, ToGeoJsonOptions } from "../../types.js";
import { collectionOf, featuresOf, type Report } from "../collection.js";
import { defined, filled } from "../defined.js";
import { lineOf } from "../lines.js";
import { polygonOf } from "../polygons.js";
import { positionsOf } from "./point.js";

type GairmetGeometry = Polygon | MultiPolygon | LineString | MultiLineString;

/** An altitude as AWC writes it: `04000`, `SFC`, `SFC00`, `FZL`, or `-1`, `null00` and nothing for none. */
function altitudeIn(text: string | undefined, report: Report): Altitude | undefined {
  if (text === undefined || /^(?:-1|null\d*|)$/.test(text)) {
    return undefined;
  }
  if (/^\d+$/.test(text)) {
    return Number(text);
  }
  const [name] = /^(?:SFC|FZL)(?=0*$)/.exec(text) ?? [];
  if (name !== "SFC" && name !== "FZL") {
    report(`has an unknown altitude, "${text}"`, ".altitude");
    return undefined;
  }
  return name;
}

function propertiesOf(gairmet: GAIRMET, report: Report): GairmetProperties {
  // One altitude has the range, and another the level.
  const first = (name: "min_ft_msl" | "max_ft_msl" | "level_ft_msl"): Altitude | undefined =>
    altitudeIn(gairmet.altitude?.find((altitude) => altitude[name] !== undefined)?.[name], report);
  const freezing = gairmet.fzl_altitude;
  return defined({
    product: "gairmet" as const,
    series: gairmet.product,
    tag: filled(gairmet.tag),
    issuedAt: gairmet.issue_time,
    validAt: gairmet.valid_time,
    expiresAt: gairmet.expire_time,
    forecastHour: gairmet.roughly_the_number_of_hours_between_the_issue_time_and_the_valid_time,
    hazard: filled(gairmet.hazard.type),
    severity: filled(gairmet.hazard.severity),
    dueTo: filled(gairmet.due_to),
    baseFtMsl: first("min_ft_msl"),
    topFtMsl: first("max_ft_msl"),
    levelFtMsl: first("level_ft_msl"),
    freezingLevelBaseFtMsl: altitudeIn(freezing?.min_ft_msl, report),
    freezingLevelTopFtMsl: altitudeIn(freezing?.max_ft_msl, report),
  });
}

function geometryOf({ area, geometry_type }: GAIRMET): GairmetGeometry | undefined {
  const [first] = area;
  return geometry_type === "LINE" && first !== undefined
    ? lineOf(positionsOf(first))
    : polygonOf(area.map((points) => [positionsOf(points)]));
}

/**
 * Converts G-AIRMETs to an area each, or a line for a freezing level. Each is a forecast for one
 * moment, `validAt`.
 *
 * @param response - What `parseGairmets` of `@avwx-ts/awc-parser/gairmet` gives.
 * @param options - What happens with G-AIRMETs that are left out.
 * @returns The features, in the order of the document. One without an area or a line is left out.
 */
export function gairmetsToGeoJson(
  response: Response,
  options: ToGeoJsonOptions = {},
): FeatureCollection<GairmetGeometry, GairmetProperties> {
  return collectionOf(response.data.GAIRMET, "data.GAIRMET", options, (gairmet, report) =>
    featuresOf(geometryOf(gairmet), propertiesOf(gairmet, report), report),
  );
}
