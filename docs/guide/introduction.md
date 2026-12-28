# Introduction

avwx-ts is a set of TypeScript packages for aviation weather: METAR, TAF, PIREP,
SIGMET, AIRMET and G-AIRMET, advisories, and forecasts of significant weather.

::: warning Not for a weather briefing
Nothing here is official, and nothing replaces a weather briefing.
:::

| Package                                           | What it is                                                                             |
| ------------------------------------------------- | -------------------------------------------------------------------------------------- |
| [`@avwx-ts/request`](/packages/request)           | The URLs of the Aviation Weather Center (AWC)                                          |
| [`@avwx-ts/awc-parser`](/packages/awc-parser)     | Parses and builds the XML of AWC                                                       |
| [`@avwx-ts/iwxxm-parser`](/packages/iwxxm-parser) | Parses and builds IWXXM, the XML of ICAO and WMO                                       |
| [`@avwx-ts/geojson`](/packages/geojson)           | Converts the reports of both to GeoJSON                                                |
| [`@avwx-ts/symbols`](/packages/symbols)           | Draws the reports as SVG or for a canvas, and gives styles for areas                   |
| [`@avwx-ts/derive`](/packages/derive)             | Calculates the ceiling, the flight category, the humidity and the wind across a runway |
| [`@avwx-ts/awc`](/packages/awc)                   | Types for the XML of AWC                                                               |
| [`@avwx-ts/iwxxm`](/packages/iwxxm)               | Types for IWXXM                                                                        |

They follow each other: a URL, a document, features, and symbols. Each also works
alone. `symbols` and `derive` take plain objects, so the weather can come from
anywhere.

## What it does not do

- **Send requests.** You get URLs, and give the text of the answer to a parser.
- **Draw a map.** Symbols are SVG text, or plain data for a canvas, and styles are plain data, for any map library.
- **Read raw text,** such as `KJFK 261951Z 28014KT 10SM FEW050`. The parsers read XML.

Next: [Getting started](/guide/getting-started).
