import { type Hazard, qualifierLabel } from "./hazards.js";

/** What a hazard is called, apart from its color. */
export type HazardName = Omit<Hazard, "color">;

const isGiven = (part: string | undefined): part is string => part !== undefined && part !== "";

/** The parts that are given, with `separator` between them. */
export const joined = (parts: readonly (string | undefined)[], separator: string): string =>
  parts.filter(isGiven).join(separator);

/** The hazard in the short text and in English. */
export function namesOf(
  code: string | undefined,
  qualifier: string | undefined,
  hazard: HazardName | undefined,
): { readonly text: string; readonly label: string } {
  if (hazard === undefined) {
    const text = joined([qualifier, code], " ");
    return { text: text === "" ? "?" : text, label: joined(["unknown hazard", text], ", ") };
  }
  const short = hazard.text ?? code;
  if (hazard.isNamed) {
    return {
      text: joined([short, qualifier], "\n"),
      label: joined([hazard.label, qualifier], ", "),
    };
  }
  const how = qualifier === undefined ? undefined : qualifierLabel(qualifier);
  return { text: joined([qualifier, short], " "), label: joined([how, hazard.label], " ") };
}
