# @avwx-ts/symbols

## 0.6.0

No changes in this release.

## 0.5.0

No changes in this release.

## 0.4.0

No changes in this release.

## 0.3.0

### Patch Changes

- d45755c: A sign with a space after it is read as a part of the weather: `- TSRA` is a thunderstorm with light rain, and no longer has unknown weather next to it.

## 0.2.0

### Minor Changes

- a58b0f5: Every symbol has `marks`: the same image as its SVG, as plain data. A canvas can draw it where SVG does not work, such as in a web worker.

  `marks` is a required property of `MapSymbol`. Only code that makes a `MapSymbol` itself has to add it; what the functions of this package return already has it.

## 0.1.0

### Minor Changes

- 8f266ee: Types, a parser and a builder for the METARs, TAFs, PIREPs, SIGMETs, G-AIRMETs and stations of the Aviation Weather Center, and for IWXXM 2025-2, the URLs of its API and cache files, their conversion to GeoJSON, the ceiling and the flight category, symbols as SVG for PIREPs, stations, weather and wind, styles for SIGMETs and G-AIRMETs, and the symbols and styles of the international charts of significant weather.
