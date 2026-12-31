/** Reports of older versions of IWXXM, and what is read from them. */
import type { IwxxmDocument, IwxxmReport } from "@avwx-ts/iwxxm";
import { parseIwxxm } from "@avwx-ts/iwxxm-parser";
import type { XmlAdapter } from "@xmlez/adapter";

const NAMESPACES =
  'xmlns:gml="http://www.opengis.net/gml/3.2" xmlns:xlink="http://www.w3.org/1999/xlink" xmlns:metce="http://def.wmo.int/metce/2013"';

export const TIME = `<gml:TimeInstant gml:id="t"><gml:timePosition>2026-01-01T00:00:00Z</gml:timePosition></gml:TimeInstant>`;

/** A report of `kind` in `version`, whose elements have no prefix. */
export const report = (kind: string, version: string, content: string, id = "r") =>
  `<${kind} xmlns="http://icao.int/iwxxm/${version}" ${NAMESPACES} gml:id="${id}" reportStatus="NORMAL" permissibleUsage="OPERATIONAL"><issueTime>${TIME}</issueTime>${content}</${kind}>`;

/** An advisory for volcanic ash with `content`. */
export const ashAdvisory = (version: string, content: string, id?: string) =>
  report("VolcanicAshAdvisory", version, `<issuingVolcanicAshAdvisoryCentre/>${content}`, id);

/** A bulletin of `reports`. */
export const bulletin = (...reports: readonly string[]) =>
  `<c:MeteorologicalBulletin xmlns:c="http://def.wmo.int/collect/2014" xmlns:gml="http://www.opengis.net/gml/3.2" gml:id="b">${reports.map((one) => `<c:meteorologicalInformation>${one}</c:meteorologicalInformation>`).join("")}<c:bulletinIdentifier>x</c:bulletinIdentifier></c:MeteorologicalBulletin>`;

/** The report of `kind` in `document`. */
export function only<K extends IwxxmReport["kind"]>(
  { reports }: IwxxmDocument,
  kind: K,
): Extract<IwxxmDocument["reports"][number], { kind: K }> {
  const [first, ...others] = reports;
  if (first?.kind !== kind || others.length > 0) {
    throw new Error(`expected one ${kind}, got ${reports.map((one) => one.kind).join(", ")}`);
  }
  return first as Extract<IwxxmDocument["reports"][number], { kind: K }>;
}

/** What is read from `xml`, and what is told. */
export function readAndTold(xml: string, adapter: XmlAdapter) {
  const told: string[] = [];
  const document = parseIwxxm(xml, adapter, {
    onReport: ({ path, message }) => told.push(`${path}: ${message}`),
  });
  return { document, told };
}
