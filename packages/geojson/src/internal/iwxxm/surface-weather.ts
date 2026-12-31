import type { CloudLayerType } from "@avwx-ts/iwxxm";
import { ceilingFtAgl, flightCategory } from "@avwx-ts/derive";

import type { Clouds, SurfaceWeather, Wind } from "../../types.js";
import type { Report } from "../collection.js";
import { defined, filled, some } from "../defined.js";
import { weatherInText } from "../weather-in-text.js";
import { codeOf, given, reasonOf } from "./given.js";
import { degreesOf, feetOf, knotsOf, type Quantity, statuteMilesOf } from "./quantities.js";

/** Clouds that are missing for a reason that says something about the sky. */
const NO_CLOUDS: Readonly<Record<string, string>> = {
  nothingOfOperationalSignificance: "NSC",
  notDetectedByAutoSystem: "NCD",
};

/** Ten kilometers, which is what `CAVOK` says that the visibility is at least. */
const GOOD_VISIBILITY: Quantity = { uom: "km", value: 10 };

/** The wind of a METAR or a TAF. */
interface SurfaceWind {
  readonly variableWindDirection?: boolean;
  readonly meanWindDirection?: Quantity;
  readonly meanWindSpeed: Quantity;
  readonly windGustSpeed?: Quantity;
}

/** The sky of a METAR or a TAF. */
interface Sky {
  readonly verticalVisibility?: Quantity;
  readonly layer?: readonly (
    | { readonly CloudLayer?: CloudLayerType; readonly nil?: never; readonly nilReason?: string }
    | { readonly nil: true; readonly nilReason?: string }
  )[];
}

/** What METARs and the periods of TAFs have in common, from the elements that they have it in. */
export interface Weather {
  readonly isCavok: boolean | undefined;
  readonly wind: SurfaceWind | undefined;
  readonly visibility: Quantity | undefined;
  readonly visibilityOperator: "ABOVE" | "BELOW" | null | undefined;
  readonly weather: readonly object[] | undefined;
  readonly sky: Sky | undefined;
  /** The property that `sky` is in, which has the reason when there is none. */
  readonly cloud: object | undefined;
}

function windOf(wind: SurfaceWind | undefined, report: Report): Wind {
  const direction = degreesOf(wind?.meanWindDirection, report);
  return defined({
    windDirectionDeg: direction,
    windIsVariable:
      direction === undefined && wind?.variableWindDirection === true ? (true as const) : undefined,
    windSpeedKt: knotsOf(wind?.meanWindSpeed, report),
    windGustKt: knotsOf(wind?.windGustSpeed, report),
  });
}

const noClouds = (missing: object | undefined): Clouds[] => {
  const cover = NO_CLOUDS[reasonOf(missing) ?? ""];
  return cover === undefined ? [] : [{ cover }];
};

function layerOf(layer: CloudLayerType, report: Report): Clouds {
  return defined({
    cover: codeOf(given(layer.amount)),
    baseFtAgl: feetOf(layer.base, report),
    type: codeOf(given(layer.cloudType)),
  });
}

function cloudsOf(
  { isCavok, sky, cloud }: Weather,
  hiddenFrom: number | undefined,
  report: Report,
): readonly Clouds[] {
  if (isCavok === true) {
    return [{ cover: "CAVOK" }];
  }
  if (hiddenFrom !== undefined) {
    return [{ cover: "OVX", baseFtAgl: hiddenFrom }];
  }
  return sky === undefined
    ? noClouds(cloud)
    : (sky.layer ?? []).flatMap((property) => {
        const layer = given(property)?.CloudLayer;
        return layer === undefined ? noClouds(property) : [layerOf(layer, report)];
      });
}

/** The codes of the weather, such as `-RA BR`, and `NSW` for the end of significant weather. */
export function weatherOf(weather: readonly object[] | undefined): string | undefined {
  const codes = (weather ?? []).flatMap((one) =>
    reasonOf(one) === "nothingOfOperationalSignificance" ? ["NSW"] : (codeOf(one) ?? []),
  );
  return some(codes)?.join(" ");
}

/**
 * The properties for the weather near the ground. `text` is the raw text of the report, when it is
 * known, and `report` is told of weather that is not in it.
 */
export function surfaceWeather(
  weather: Weather,
  text: string | undefined,
  report: Report,
): SurfaceWeather {
  const { isCavok, visibility, visibilityOperator } = weather;
  const verticalVisibilityFt = feetOf(weather.sky?.verticalVisibility, report);
  const conditions = defined({
    visibilitySm: statuteMilesOf(isCavok === true ? GOOD_VISIBILITY : visibility, report),
    clouds: some(cloudsOf(weather, verticalVisibilityFt, report)),
    verticalVisibilityFt,
  });
  return defined({
    ...conditions,
    flightCategory: flightCategory(conditions),
    ceilingFtAgl: ceilingFtAgl(conditions),
    visibilityIsMore:
      isCavok === true || visibilityOperator === "ABOVE" ? (true as const) : undefined,
    ...windOf(weather.wind, report),
    weather: filled(weatherInText(weatherOf(weather.weather), text, report)),
  });
}
