/** Looks at what the parser could not read: some of it is expected, and all else is a problem. */
import type { XmlReadReport } from "@xmlez/adapter";

const SHOWN = 10;

const CALM = /(?:^|\s)000\/00(?:\s|$)/;

const SPEED = /^\/response\/data\/AircraftReport(?:\[(\d+)\])?\/wind_speed_kt$/;

function rawTextOf(report: unknown): string {
  return typeof report === "object" && report !== null && "raw_text" in report
    ? String(report.raw_text)
    : "";
}

/**
 * Whether it is the speed of a calm wind in a PIREP. AWC wrote `<wind_speed_kt></wind_speed_kt>` for
 * `000/00` on December 31, 2026, and a speed of 0 for none of 1,276 reports.
 */
function isCalmWind(
  { path, reason }: Pick<XmlReadReport, "path" | "reason">,
  reports: readonly unknown[],
): boolean {
  const speed = SPEED.exec(path);
  return (
    speed !== null &&
    reason === "emptyValue" &&
    CALM.test(rawTextOf(reports[Number(speed[1] ?? 0)]))
  );
}

/**
 * What to print about `told`, and what of it is a problem.
 *
 * @param told - What the parser told to `onReport`.
 * @param reports - The reports that it read, in the order of the document.
 */
export function notRead(
  told: readonly Pick<XmlReadReport, "path" | "reason" | "message">[],
  reports: readonly unknown[],
): { readonly notes: readonly string[]; readonly problems: readonly string[] } {
  const others = told.filter((one) => !isCalmWind(one, reports));
  const calm = told.length - others.length;
  const counts = new Map<string, number>();
  for (const { path, message } of others) {
    const text = `${path.replace(/\[\d+\]/g, "")}: ${message}`;
    counts.set(text, (counts.get(text) ?? 0) + 1);
  }
  return {
    notes: calm === 0 ? [] : [`${calm} have a calm wind without a speed`],
    problems: [...counts].slice(0, SHOWN).map(([text, count]) => `${count} times ${text}`),
  };
}
