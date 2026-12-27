/** The names of what is on the international charts, with those of SIGMETs. */
import { HAZARDS } from "./hazards.js";
import type { HazardName } from "./names.js";

const CHART: ReadonlyMap<string, HazardName> = new Map<string, HazardName>([
  ["CB", { label: "cumulonimbus" }],
  ["CI", { label: "cirrus" }],
  ["CC", { label: "cirrocumulus" }],
  ["CS", { label: "cirrostratus" }],
  ["AC", { label: "altocumulus" }],
  ["AS", { label: "altostratus" }],
  ["NS", { label: "nimbostratus" }],
  ["SC", { label: "stratocumulus" }],
  ["ST", { label: "stratus" }],
  ["CU", { label: "cumulus" }],
  ["CLOUD", { label: "clouds" }],
  ["JETSTREAM", { label: "jet stream" }],
  ["TROPOPAUSE", { label: "tropopause" }],
  ["VOLCANO", { label: "volcanic eruption", isNamed: true }],
  ["RADIATION", { label: "radiation" }],
]);

/** What space weather disturbs. */
const DISTURBED: ReadonlyMap<string, string> = new Map([
  ["HF COM", "HF radio"],
  ["SATCOM", "satellite communication"],
  ["GNSS", "satellite navigation"],
]);

/** What `code` disturbs, when it is the hazard of an advisory for space weather, such as `HF COM AND GNSS`. */
function disturbedBy(code: string): readonly string[] {
  const parts = code.split(" AND ").map((part) => DISTURBED.get(part));
  return parts.every((part) => part !== undefined) ? parts : [];
}

/** Whether `code` is of space weather. */
export const isOfSpace = (code: string | undefined): boolean =>
  code === "RADIATION" || disturbedBy(code ?? "").length > 0;

export function chartHazard(code: string | undefined): HazardName | undefined {
  const disturbed = disturbedBy(code ?? "");
  return disturbed.length > 0
    ? { label: `disturbance of ${disturbed.join(" and ")}` }
    : (HAZARDS.get(code) ?? CHART.get(code ?? ""));
}
