# @avwx-ts/iwxxm

## 0.5.0

No changes in this release.

## 0.4.0

### Minor Changes

- 66f55e9: `parseIwxxm` gives the raw text of the reports of the Aviation Weather Center, which writes it in a comment, as `rawText` of each report. The features of `@avwx-ts/geojson/iwxxm` have it too. Weather that is not in it, such as hail from `GRID29013KT`, is left out of METARs and TAFs and told to `onReport`, as it is for the XML of AWC.

## 0.3.0

No changes in this release.

## 0.2.0

No changes in this release.

## 0.1.0

### Minor Changes

- 8f266ee: Types, a parser and a builder for the METARs, TAFs, PIREPs, SIGMETs, G-AIRMETs and stations of the Aviation Weather Center, and for IWXXM 2025-2, the URLs of its API and cache files, their conversion to GeoJSON, the ceiling and the flight category, symbols as SVG for PIREPs, stations, weather and wind, styles for SIGMETs and G-AIRMETs, and the symbols and styles of the international charts of significant weather.
