/** Documents of IWXXM for tests, from small parts. */
import { parseIwxxm } from "@avwx-ts/iwxxm-parser";
import { saxAdapter } from "@xmlez/adapter-sax";

export const NAMESPACES =
  'xmlns="http://icao.int/iwxxm/2025-2" xmlns:gml="http://www.opengis.net/gml/3.2" xmlns:aixm="http://www.aixm.aero/schema/5.1.1" xmlns:metce="http://def.wmo.int/metce/2013" xmlns:xlink="http://www.w3.org/1999/xlink" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"';

export const NIL = "http://codes.wmo.int/common/nil";

export const parse = (xml: string) => parseIwxxm(xml, saxAdapter, { errors: "throw" });

/** A report. `text` is its raw text, in a comment as AWC writes it. */
export const report = (kind: string, content: string, text?: string) =>
  parse(
    `<${kind} ${NAMESPACES} gml:id="r" reportStatus="NORMAL" permissibleUsage="NON-OPERATIONAL"${kind === "METAR" ? ' automatedStation="true"' : ""}>${text === undefined ? "" : `<!--TAC: ${text}-->`}<issueTime><gml:TimeInstant gml:id="i"><gml:timePosition>2026-01-01T00:00:00Z</gml:timePosition></gml:TimeInstant></issueTime>${content}</${kind}>`,
  );

export const ring = (positions: string) =>
  `<gml:LinearRing><gml:posList>${positions}</gml:posList></gml:LinearRing>`;

/** The edges of an area, and of the holes in it. */
export const patch = (exterior: string, ...holes: readonly string[]) =>
  `<gml:PolygonPatch><gml:exterior>${exterior}</gml:exterior>${holes.map((hole) => `<gml:interior>${hole}</gml:interior>`).join("")}</gml:PolygonPatch>`;

export const volume = (exterior: string, limits = "", holes: readonly string[] = []) =>
  `<aixm:AirspaceVolume gml:id="v">${limits}<aixm:horizontalProjection><aixm:Surface gml:id="u" srsDimension="2" srsName="http://www.opengis.net/def/crs/EPSG/0/4326"><gml:patches>${patch(exterior, ...holes)}</gml:patches></aixm:Surface></aixm:horizontalProjection></aixm:AirspaceVolume>`;

export const area = (exterior: string, limits = "", holes: readonly string[] = []) =>
  `<geometry>${volume(exterior, limits, holes)}</geometry>`;

export const UNIT = (designator: string) =>
  `<issuingAirTrafficServicesUnit><aixm:Unit gml:id="n"><aixm:timeSlice><aixm:UnitTimeSlice gml:id="ns"><gml:validTime/><aixm:interpretation>SNAPSHOT</aixm:interpretation><aixm:designator>${designator}</aixm:designator></aixm:UnitTimeSlice></aixm:timeSlice></aixm:Unit></issuingAirTrafficServicesUnit>`;

export const instant = (hour: string) =>
  `<phenomenonTime><gml:TimeInstant gml:id="h${hour}"><gml:timePosition>2026-01-01T${hour}:00:00Z</gml:timePosition></gml:TimeInstant></phenomenonTime>`;

export const point = (name: string, position: string) =>
  `<${name}><gml:Point gml:id="q" srsName="http://www.opengis.net/def/crs/EPSG/0/4326"><gml:pos>${position}</gml:pos></gml:Point></${name}>`;

export const circle = (center: string, radius: number, uom = "km") =>
  `<gml:Ring><gml:curveMember><gml:Curve gml:id="w"><gml:segments><gml:CircleByCenterPoint numArc="1"><gml:pos>${center}</gml:pos><gml:radius uom="${uom}">${radius}</gml:radius></gml:CircleByCenterPoint></gml:segments></gml:Curve></gml:curveMember></gml:Ring>`;

/** An element with a unit that has a name and a designator. */
export const center = (name: string, unit: string, designator: string) =>
  `<${name}><aixm:Unit gml:id="n"><aixm:timeSlice><aixm:UnitTimeSlice gml:id="ns"><gml:validTime/><aixm:interpretation>SNAPSHOT</aixm:interpretation><aixm:name>${unit}</aixm:name><aixm:designator>${designator}</aixm:designator></aixm:UnitTimeSlice></aixm:timeSlice></aixm:Unit></${name}>`;

export const moment = (name: string, time: string) =>
  `<${name}><gml:TimeInstant gml:id="${name}"><gml:timePosition>${time}</gml:timePosition></gml:TimeInstant></${name}>`;
