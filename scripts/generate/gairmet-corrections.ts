/** G-AIRMETs have other names than their schema, and altitudes of another structure. */
import type { Correction } from "./corrections.ts";

const HOURS = "roughly_the_number_of_hours_between_the_issue_time_and_the_valid_time";

/** An element that AWC gives another name: where it is declared, and where it is used. */
const renamed = (from: string, to: string): Correction => ({
  find: `"${from}"`,
  replace: `"${to}"`,
  times: 2,
  reason: `AWC sends ${to}`,
});

const RANGE = `
        <xsd:complexType>
            <xsd:attribute name="min_ft_msl" type="xsd:int" />
            <xsd:attribute name="max_ft_msl" type="xsd:int" />
        </xsd:complexType>`;

export const GAIRMET_CORRECTIONS: readonly Correction[] = [
  renamed("receiptTime", "receipt_time"),
  renamed("issueTime", "issue_time"),
  renamed("expireTime", "expire_time"),
  renamed("forecastHour", HOURS),
  renamed("validTime", "valid_time"),
  renamed("geometryType", "geometry_type"),
  {
    find: '<xsd:element ref="product" minOccurs="1"/>',
    replace: '<xsd:element ref="product" minOccurs="1"/><xsd:element ref="tag" minOccurs="0"/>',
    reason: "AWC sends a tag, such as 1C, which tells the areas of a product apart",
  },
  {
    find: '<xsd:element name="product" type="xsd:string"/>',
    replace:
      '<xsd:element name="product" type="xsd:string"/><xsd:element name="tag" type="xsd:string"/>',
    reason: "the declaration of the tag",
  },
  {
    find: '<xsd:element ref="altitude" minOccurs="0"/>',
    replace: '<xsd:element ref="altitude" minOccurs="0" maxOccurs="unbounded"/>',
    reason: "AWC sends one altitude with a range, and another with a level",
  },
  {
    find: `<xsd:element name="altitude" >${RANGE}`,
    replace: `<xsd:element name="altitude">
        <xsd:complexType>
            <xsd:attribute name="min_ft_msl" type="xsd:string" />
            <xsd:attribute name="max_ft_msl" type="xsd:string" />
            <xsd:attribute name="level_ft_msl" type="xsd:string" />
        </xsd:complexType>`,
    reason: "AWC writes SFC and FZL for some altitudes, and has a level",
  },
  {
    find: `<xsd:element name="fzl_altitude" >${RANGE}`,
    replace: `<xsd:element name="fzl_altitude">
        <xsd:complexType>
            <xsd:sequence>
                <xsd:element name="min_ft_msl" type="xsd:string" minOccurs="0"/>
                <xsd:element name="max_ft_msl" type="xsd:string" minOccurs="0"/>
            </xsd:sequence>
        </xsd:complexType>`,
    reason: "AWC sends elements in place of attributes",
  },
];
