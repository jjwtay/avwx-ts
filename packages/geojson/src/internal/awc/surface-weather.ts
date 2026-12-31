import { ceilingFtAgl, flightCategory } from "@avwx-ts/derive";

import type { SurfaceWeather } from "../../types.js";
import type { Report } from "../collection.js";
import { defined, filled, some } from "../defined.js";
import { weatherInText } from "../weather-in-text.js";

/** What METARs and the periods of TAFs have in common in the documents of AWC. */
interface Weather {
  readonly wind_dir_degrees?: string;
  readonly wind_speed_kt?: number;
  readonly wind_gust_kt?: number;
  readonly visibility_statute_mi?: string;
  readonly vert_vis_ft?: number;
  readonly altim_in_hg?: number;
  readonly wx_string?: string;
  readonly sky_condition?: readonly {
    readonly sky_cover?: string;
    readonly cloud_base_ft_agl?: number;
    readonly cloud_type?: string;
  }[];
}

/** `text` as a number, or `undefined` when it is not one. */
const numberIn = (text: string | undefined): number | undefined =>
  text !== undefined && /^\d+(?:\.\d+)?$/.test(text) ? Number(text) : undefined;

/**
 * The properties for the weather near the ground. AWC writes `10+` for more than ten miles. `text` is
 * the raw text of the report, and `report` is told of what is not in it.
 */
export function surfaceWeather(
  weather: Weather,
  text: string | undefined,
  report: Report,
): SurfaceWeather {
  const visibility = weather.visibility_statute_mi;
  const clouds = some(
    weather.sky_condition?.map((layer) =>
      defined({
        cover: layer.sky_cover,
        baseFtAgl: layer.cloud_base_ft_agl,
        type: filled(layer.cloud_type),
      }),
    ),
  );
  const conditions = defined({
    visibilitySm: numberIn(visibility?.replace(/\+$/, "")),
    clouds,
    verticalVisibilityFt: weather.vert_vis_ft,
  });
  return defined({
    ...conditions,
    flightCategory: flightCategory(conditions),
    ceilingFtAgl: ceilingFtAgl(conditions),
    visibilityIsMore: visibility?.endsWith("+") ? (true as const) : undefined,
    windDirectionDeg: numberIn(weather.wind_dir_degrees),
    windIsVariable: weather.wind_dir_degrees === "VRB" ? (true as const) : undefined,
    windSpeedKt: weather.wind_speed_kt,
    windGustKt: weather.wind_gust_kt,
    altimeterInHg: weather.altim_in_hg,
    weather: filled(
      weatherInText(weather.wx_string, text, (message) => report(message, ".wx_string")),
    ),
  });
}
