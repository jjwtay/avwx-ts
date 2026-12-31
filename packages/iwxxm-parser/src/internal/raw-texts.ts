import type { IwxxmDocument, IwxxmReport } from "@avwx-ts/iwxxm";

/**
 * The start tag of a report, with the text that AWC writes in a comment right after it:
 * `<iwxxm:TAF …><!--TAC: TAF KJFK …-->`. Other comments and sections are found too, so that a tag in
 * one of them is not taken for a report.
 */
const partsOf = (kinds: readonly string[]): RegExp =>
  new RegExp(
    `<!\\[CDATA\\[[^]*?\\]\\]>|<!--[^]*?-->|<(?:[^\\s<>/:!?]+:)?(?:${kinds.join("|")})(?=[\\s>])(?:[^<>"']|"[^"]*"|'[^']*')*>(?:\\s*<!--TAC: ([^]*?)-->)?`,
    "g",
  );

/**
 * `reports` with the raw text that `xml` has for them. An adapter gives no comments, and the METARs of
 * AWC have no identifier, so a text belongs to a report by their order. When they are not as many, such
 * as when a report could not be read, a text could be that of another report, and none is given.
 *
 * @param kinds - The names of the elements that are reports.
 */
export function withRawTexts(
  reports: readonly IwxxmReport[],
  xml: string,
  kinds: readonly string[],
): IwxxmDocument["reports"] {
  const texts = [...xml.matchAll(partsOf(kinds))]
    .filter(([found]) => !found.startsWith("<!"))
    .map(([, text]) => text);
  if (texts.length !== reports.length) {
    return reports;
  }
  return reports.map((report, index) => {
    const rawText = texts[index];
    return rawText === undefined ? report : { ...report, rawText };
  });
}
