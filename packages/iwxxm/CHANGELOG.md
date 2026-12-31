# @avwx-ts/iwxxm

## 0.6.0

### Minor Changes

- 92c0bea: `parseIwxxm` reads IWXXM 3.0, 2021-2 and 2023-1 too, and converts the reports to 2025-2. `convertedFrom` of a report is the version that it had. What 2025-2 has no place for, such as the state of the runways in a METAR, is told to `onReport`. Before, such a report threw, or was left out of a bulletin: use `olderVersions: false` to keep that. `@avwx-ts/iwxxm-parser/elements` has `convertingAdapter` for its functions, and `@avwx-ts/iwxxm` the type `OlderIwxxmVersion`.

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
