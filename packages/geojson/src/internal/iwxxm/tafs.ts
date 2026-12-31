import type { IwxxmDocument, MeteorologicalAerodromeForecastType, TAF } from "@avwx-ts/iwxxm";
import type { FeatureCollection, Point } from "geojson";

import type { TafProperties, ToGeoJsonOptions } from "../../types.js";
import { collectionOf, featuresOf, type Report } from "../collection.js";
import { defined } from "../defined.js";
import { aerodromeOf } from "./aerodrome.js";
import { surfaceWeather } from "./surface-weather.js";
import { type Period, periodOf } from "./times.js";
import { reportsOf } from "./links.js";

type Indicator = MeteorologicalAerodromeForecastType["changeIndicator"];

interface Change {
  readonly change?: string;
  readonly probabilityPercent?: number;
}

/** The changes, by the codes of a TAF. */
const CHANGES: Readonly<Record<NonNullable<Indicator>, Change>> = {
  BECOMING: { change: "BECMG" },
  FROM: { change: "FM" },
  TEMPORARY_FLUCTUATIONS: { change: "TEMPO" },
  PROBABILITY_30: { change: "PROB", probabilityPercent: 30 },
  PROBABILITY_30_TEMPORARY_FLUCTUATIONS: { change: "TEMPO", probabilityPercent: 30 },
  PROBABILITY_40: { change: "PROB", probabilityPercent: 40 },
  PROBABILITY_40_TEMPORARY_FLUCTUATIONS: { change: "TEMPO", probabilityPercent: 40 },
};

/** Whether the weather stays after a change, until the next one that lasts. */
const isLasting = (indicator: Indicator): boolean =>
  indicator === undefined || indicator === "FROM" || indicator === "BECOMING";

interface Forecast {
  readonly forecast: MeteorologicalAerodromeForecastType;
  readonly period: Period;
}

/** The forecasts of a TAF, each with the time that is written in it. The first one can have a link to that of the TAF. */
function forecastsOf({ baseForecast, changeForecast = [], validPeriod }: TAF): readonly Forecast[] {
  return [baseForecast, ...changeForecast].flatMap((property) => {
    const forecast = property?.MeteorologicalAerodromeForecast;
    if (forecast === undefined) {
      return [];
    }
    const { TimePeriod: own } = forecast.phenomenonTime;
    return [{ forecast, period: periodOf(own ?? validPeriod?.TimePeriod) }];
  });
}

const timeOf = (text: string | undefined): number => Date.parse(text ?? "");

/** Until when a change that lasts is valid: when the next one begins, or else until the TAF ends. */
function endOf(from: string | undefined, all: readonly Forecast[], end: string | undefined) {
  return (
    all
      .filter(({ forecast }) => isLasting(forecast.changeIndicator))
      .map(({ period }) => period.from)
      .filter((next) => timeOf(next) > timeOf(from))
      .toSorted((a, b) => timeOf(a) - timeOf(b))[0] ?? end
  );
}

function propertiesOf(
  { forecast, period }: Forecast,
  all: readonly Forecast[],
  taf: TAF,
  text: string | undefined,
  report: Report,
) {
  const indicator = forecast.changeIndicator;
  return {
    validFrom: period.from,
    validTo: isLasting(indicator)
      ? endOf(period.from, all, periodOf(taf.validPeriod?.TimePeriod).to)
      : period.to,
    ...(indicator === undefined ? {} : CHANGES[indicator]),
    // AWC writes until when the weather stays after the change.
    changeCompleteAt:
      indicator === "BECOMING" && taf.translationCentreName !== "NWS/AWC" ? period.to : undefined,
    ...surfaceWeather(
      {
        isCavok: forecast.cloudAndVisibilityOK,
        wind: forecast.surfaceWind?.AerodromeSurfaceWindForecast,
        visibility: forecast.prevailingVisibility,
        visibilityOperator: forecast.prevailingVisibilityOperator,
        weather: forecast.weather,
        sky: forecast.cloud?.AerodromeCloudForecast,
        cloud: forecast.cloud,
      },
      text,
      report,
    ),
  };
}

/**
 * Converts TAFs of IWXXM to a point for each of their periods, with the times from which and until
 * which it is valid. Periods are not merged: one with a `change` other than `FM` only has what changes.
 *
 * @param document - What `parseIwxxm` of `@avwx-ts/iwxxm-parser` gives. Other reports in it are ignored.
 * @param options - What happens with TAFs that are left out.
 * @returns The features, in the order of the document. A TAF without a position or a forecast, such as
 * one that cancels another, is left out.
 */
export function tafsToGeoJson(
  document: IwxxmDocument,
  options: ToGeoJsonOptions = {},
): FeatureCollection<Point, TafProperties> {
  return collectionOf(reportsOf(document), "reports", options, (taf, report) => {
    if (taf.kind !== "TAF") {
      return [];
    }
    const { point, stationId, elevationM } = aerodromeOf(taf.aerodrome, report);
    const forecasts = forecastsOf(taf);
    if (point === undefined || forecasts.length === 0) {
      report(point === undefined ? "has no position" : "has no forecast");
      return [];
    }
    const { from, to } = periodOf(taf.validPeriod?.TimePeriod);
    const ofTaf = defined({
      product: "taf" as const,
      stationId,
      issuedAt: taf.issueTime.TimeInstant?.timePosition?.value,
      tafValidFrom: from,
      tafValidTo: to,
      elevationM,
      rawText: taf.rawText,
    });
    return forecasts.flatMap((forecast) =>
      featuresOf(
        point,
        defined({ ...ofTaf, ...propertiesOf(forecast, forecasts, taf, taf.rawText, report) }),
        report,
      ),
    );
  });
}
