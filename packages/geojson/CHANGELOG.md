# @avwx-ts/geojson

## 0.6.0

### Patch Changes

- 3e189bf: The areas of IWXXM are also converted when they are in `gml:polygonPatches`, as some services write them. SIGMETs, AIRMETs and advisories with such areas had no geometry before, and were left out.
- Updated dependencies [92c0bea]
  - @avwx-ts/iwxxm@0.6.0
  - @avwx-ts/awc@0.6.0
  - @avwx-ts/derive@0.6.0

## 0.5.0

### Minor Changes

- 7c360b0: `@avwx-ts/geojson/iwxxm` converts notices of volcano observatories (VONA), with `volcanoObservatoryNoticesToGeoJson`, and quantitative information on concentrations of volcanic ash (QVA), with `volcanicAshConcentrationsToGeoJson`. A hole in an area of IWXXM is now a hole in the polygon; it was filled before, and told to `onReport`.

### Patch Changes

- @avwx-ts/awc@0.5.0
  - @avwx-ts/derive@0.5.0
  - @avwx-ts/iwxxm@0.5.0

## 0.4.0

### Minor Changes

- 66f55e9: `parseIwxxm` gives the raw text of the reports of the Aviation Weather Center, which writes it in a comment, as `rawText` of each report. The features of `@avwx-ts/geojson/iwxxm` have it too. Weather that is not in it, such as hail from `GRID29013KT`, is left out of METARs and TAFs and told to `onReport`, as it is for the XML of AWC.

### Patch Changes

- Updated dependencies [66f55e9]
  - @avwx-ts/iwxxm@0.4.0
  - @avwx-ts/awc@0.4.0
  - @avwx-ts/derive@0.4.0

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
