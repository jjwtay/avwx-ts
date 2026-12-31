/** The namespaces of the elements that this package looks at itself. */
export const AIXM = "http://www.aixm.aero/schema/5.1.1";
export const COLLECT = "http://def.wmo.int/collect/2014";
export const GML = "http://www.opengis.net/gml/3.2";
export const IWXXM = "http://icao.int/iwxxm/2025-2";
export const XLINK = "http://www.w3.org/1999/xlink";
export const XSI = "http://www.w3.org/2001/XMLSchema-instance";

/** Whether an element with `name`, as `{namespace-uri}name`, is of IWXXM, in whatever version. */
export const isOfAnyVersion = (name: string): boolean => name.startsWith("{http://icao.int/iwxxm/");
