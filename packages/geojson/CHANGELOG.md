# @avwx-ts/geojson

## 0.3.0

### Patch Changes

- d45755c: `metarsToGeoJson` and `tafsToGeoJson` of `/awc` leave out weather that is not in the raw text of the report, and tell `onReport`. The Aviation Weather Center seems to find codes inside of other words, such as hail (`GR`) in `GRID29013KT`, which gave hail at the South Pole.
- Updated dependencies [780ba10]
  - @avwx-ts/derive@0.3.0
  - @avwx-ts/awc@0.3.0
  - @avwx-ts/iwxxm@0.3.0

## 0.2.0

### Patch Changes

- @avwx-ts/awc@0.2.0
  - @avwx-ts/derive@0.2.0
  - @avwx-ts/iwxxm@0.2.0

## 0.1.0

### Minor Changes

- 8f266ee: Types, a parser and a builder for the METARs, TAFs, PIREPs, SIGMETs, G-AIRMETs and stations of the Aviation Weather Center, and for IWXXM 2025-2, the URLs of its API and cache files, their conversion to GeoJSON, the ceiling and the flight category, symbols as SVG for PIREPs, stations, weather and wind, styles for SIGMETs and G-AIRMETs, and the symbols and styles of the international charts of significant weather.

### Patch Changes

- Updated dependencies [8f266ee]
  - @avwx-ts/awc@0.1.0
  - @avwx-ts/iwxxm@0.1.0
  - @avwx-ts/derive@0.1.0
