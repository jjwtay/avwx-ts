/** Looks at what a conversion to GeoJSON left out: some of it is expected, as long as it is not much. */
import type { ToGeoJsonReport } from "@avwx-ts/geojson";

const SHOWN = 10;

/** How a report of weather that AWC found in another word begins. */
export const NOT_IN_TEXT = "has weather that is not in its text";

/** What is expected, how it is said for several, and in which part of the reports it is at most. */
const EXPECTED = [
  // AWC does not know the position of some stations: of 4 in 100 on December 26, 2026.
  { message: "has no position", summary: "have no position", most: 0.1 },
  // AWC finds codes in other words: in 6 of 2,906 TAFs on December 31, 2026. If it is much more, then
  // weather that the text does have may be left out.
  {
    message: NOT_IN_TEXT,
    summary: "have weather that is not in their text",
    most: 0.01,
  },
] as const;

/** What to print about `left`, and what of it is a problem. `reports` is how many were converted. */
export function leftOut(
  left: readonly ToGeoJsonReport[],
  reports: number,
): { readonly notes: readonly string[]; readonly problems: readonly string[] } {
  const expected = EXPECTED.flatMap(({ message, summary, most }) => {
    const found = left.filter((one) => one.message.startsWith(message));
    if (found.length === 0) {
      return [];
    }
    const details = found.map((one) => one.message.slice(message.length).replace(/^, /, ""));
    const codes = [...new Set(details)].filter((detail) => detail !== "").join(", ");
    const text = `${found.length} ${summary}${codes === "" ? "" : `: ${codes}`}`;
    return [{ text, isMuch: found.length > reports * most }];
  });
  const others = left.filter(
    (one) => !EXPECTED.some(({ message }) => one.message.startsWith(message)),
  );
  return {
    notes: expected.map(({ text }) => text),
    problems: [
      ...others.slice(0, SHOWN).map(({ path, message }) => `${path} ${message}`),
      ...expected.filter(({ isMuch }) => isMuch).map(({ text }) => text),
    ],
  };
}
