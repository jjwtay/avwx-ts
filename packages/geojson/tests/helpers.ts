import type { ToGeoJsonOptions, ToGeoJsonReport } from "../src/index.js";

/** What every response has, apart from its data. */
export const RESPONSE = {
  kind: "response",
  request_index: 1,
  data_source: { kind: "data_source" },
  request: { kind: "request" },
  errors: { kind: "errors" },
  warnings: { kind: "warnings" },
  time_taken_ms: 0,
} as const;

/** Options that collect the reports, and the reports. */
export function collecting(): { options: ToGeoJsonOptions; reports: ToGeoJsonReport[] } {
  const reports: ToGeoJsonReport[] = [];
  return { reports, options: { onReport: (report) => reports.push(report) } };
}

/** Points of an area, from pairs of longitude and latitude. */
export const points = (...pairs: readonly (readonly [number, number])[]) =>
  pairs.map(([longitude, latitude]) => ({ kind: "point", longitude, latitude }) as const);
