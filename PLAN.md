# Plan

Typed aviation weather for TypeScript. Started from the [roadmap of wms-ts](https://github.com/jjwtay/wms-ts/blob/main/ROADMAP.md) on December 26, 2026. The decisions are at the end.

## Scope

Supporting libraries for an application that comes later. They parse and build documents, convert them to GeoJSON, and make symbols.

- **Two formats:** the XML of the Aviation Weather Center (AWC) of the United States first, and IWXXM, the international format of ICAO and WMO, after it.
- **No map libraries,** and no conversion to the styles of one.
- **No fetching.** `request` returns URLs.
- **No raw text.** `metar-taf-parser` and `@squawk/weather` already read METAR and TAF as they are sent. The raw text of a report is kept as text.
- **Only what has a schema.** AWC has center weather advisories, the convective forecast and winds aloft in other formats, not in XML.

## Packages

| Package                 | What it is                                                                          | Source         |
| ----------------------- | ----------------------------------------------------------------------------------- | -------------- |
| `@avwx-ts/awc`          | Types for the XML of AWC                                                            | Generated      |
| `@avwx-ts/awc-parser`   | Parses and builds it                                                                | Generated core |
| `@avwx-ts/request`      | URLs for the API and the cache files of AWC                                         | Hand-written   |
| `@avwx-ts/geojson`      | Reports as features, the same for both formats                                      | Hand-written   |
| `@avwx-ts/derive`       | Flight category and ceiling, humidity, and wind across a runway                     | Hand-written   |
| `@avwx-ts/symbols`      | Station plots, PIREP symbols and wind barbs as SVG and as data, and styles of areas | Hand-written   |
| `@avwx-ts/iwxxm`        | Types for IWXXM 2025-2                                                              | Generated      |
| `@avwx-ts/iwxxm-parser` | Parses and builds it, and converts older versions                                   | Generated core |

The two formats have a parser each, unlike in `wms-ts`: the types of AWC are 1,600 lines, and those of IWXXM 50,000.

## What AWC sends, and what its schemas say

Measured on December 26, 2026, with parsers generated from the unmodified schemas, on the cache files of AWC, which have all current reports.

| Product  | Schema              | Reports | Read  | Time   | Problem                                                                                |
| -------- | ------------------- | ------- | ----- | ------ | -------------------------------------------------------------------------------------- |
| METAR    | `metar2_0`          | 5,076   | 5,076 | 212 ms |                                                                                        |
| TAF      | `taf2_0`            | 2,812   | 2,812 | 225 ms |                                                                                        |
| SIGMET   | `sigmet1_1`         | 126     | 126   | 32 ms  |                                                                                        |
| Stations | `station2_0`        | 9,968   | 8,923 | 198 ms | `icao_id` is required, and missing for stations without one                            |
| PIREP    | `aircraftreport2_0` | 590     | 3     | 33 ms  | `wx_string` is required, and nearly always missing                                     |
| G-AIRMET | `gairmet2_0`        | 178     | 0     | 25 ms  | The schema has `receiptTime`, the document `receipt_time`, and so on for most elements |

- **The order of elements is not a problem.** A validator rejects it in PIREPs and stations, but the generated parsers read any order.
- **So the corrections are few.** They were tried on the same files: all 590 PIREPs and all 178 G-AIRMETs are read with nothing reported, and 9,965 of the 9,968 stations.
  - PIREP: `wx_string` becomes optional.
  - Stations: `icao_id` becomes optional, and so do `latitude`, `longitude` and `site`, which the other three do not all have.
  - G-AIRMET: six elements get the names they really have, `tag` is added, `altitude` can repeat and has `level_ft_msl`, and `fzl_altitude` has elements in place of attributes. `forecastHour` is really called `roughly_the_number_of_hours_between_the_issue_time_and_the_valid_time`.
- **A station without a coordinate is most likely at zero.** Of 9,968 stations none has a coordinate or an elevation of 0, and the Greenwich Lightship has no longitude. METARs and TAFs do have zeros. The parser leaves the coordinate out, and `geojson` takes it as 0 when only one is missing.
- **Altitudes of G-AIRMETs are text,** since AWC writes `SFC`, `FZL` and leftovers such as `null00`, `SFC00`, `-1` and nothing at all. The parser keeps them, and `geojson` turns them into numbers, the surface, the freezing level or no value.
- **G-AIRMETs cover the 48 contiguous states only.** The AIRMETs of Alaska are not in this XML, but AWC lists IWXXM for them.
- **The older endpoints of SIGMET differ too.** `airsigmet` sends `movement_spd_kt` for `movement_speed_kt`, and `isigmet` sends `ISIGMET` for `SIGMET`. The endpoint `sigmet` is valid, and had as many reports as both together.

### Corrections

The copies in `schemas/` stay as published. The corrections are a list in `scripts/generate/`, each with a reason, applied before the types are generated. When AWC changes a schema so that a correction no longer fits, the generation stops.

A check against the live cache files is a command of its own, `npm run check:live`, and a scheduled workflow. It is not a part of `npm run check`, so that AWC being down never blocks a change.

### Facts about the service

- At most 400 reports for each request, and 100 requests each minute. AWC asks to use the cache files for more.
- **The parameter `level` is left out of `request`.** It gave the same reports for 350 and for 35000.
- **No cross-origin requests:** a web page cannot ask AWC itself and needs a server in between. The README of `request` has to say so.
- The pages and data of the National Weather Service are in the public domain, unless noted otherwise. So real documents can be fixtures, with a note of their source, and must not be presented as official once modified.

## AWC types and parser

- **An entry point for each product,** such as `@avwx-ts/awc-parser/metar`. Every schema has its own `response` and `data`, so they cannot share a module, and an application loads only what it uses.
- **What cannot be read is left out and reported** to `onReport`, as in `wms-ts`. One bad report does not lose the others.
- **Errors in the document** are kept: `<errors>` and `<warnings>` are part of the response.

## GeoJSON

- **One set of properties for both formats,** with the unit in the name, such as `windSpeedKt`. IWXXM is converted to it.
- **Weather that the raw text does not have is left out,** and reported. AWC finds codes for weather inside of other words: hail in `GRID`, sand in the name `LBSA`, mist in `VBR02KT`. A code stays when any group for weather in the text has it, since AWC also splits and reorders groups, and losing a thunderstorm is worse than a wrong code. So one that another period of the TAF has is not noticed. The same is done for the IWXXM of AWC, which has the same codes.
- **The raw text of IWXXM** is in a comment that AWC writes after the start tag of each report. An adapter gives no comments, and the METARs of AWC have no identifier, so `parseIwxxm` finds the texts in the XML and gives them to the reports by their order: all of them, or none when they are not as many.
- **Every feature has the raw text,** where the report has one, and the times that the report has: of an observation, from which and until which it is valid, or the one moment that a G-AIRMET is for.
- **A TAF is a feature for each forecast period.** Temporary and probable changes are marked as such, not merged.
- **Areas follow RFC 7946:** closed, counterclockwise, and split where they cross the antimeridian, which SIGMETs of the Pacific do.
- A freezing level is a line, not an area.
- **What AWC writes for something unknown is left out.** That is -99.99 for both coordinates and 9999 for an elevation, of 4 stations in 100, and an altitude of 0 in a PIREP, which is for `FLDURD`, `FLDURC` and `FLUNKN`. A report without a position has no feature, and is reported.
- **The flight category is calculated,** and not taken from AWC, so that it means the same for TAFs and IWXXM. It was that of AWC for all 5,076 METARs, also where AWC gives none. One on December 31, 2026 differs: AWC does not count a vertical visibility of 0, so that `2200 -SN VV000` is `IFR` there, and `LIFR` here.

## Calculations

- **The wind on a runway takes true directions,** as METARs have them. The name of the property, `headingTrueDeg`, says so at each use, since the number of a runway is magnetic.
- **Variable wind has no answer** instead of the worst case, which would look like a wind that was measured. The README says what the worst case is.
- **Humidity is over water,** also below freezing, as the dew point of a METAR is.

## Symbols

- **Input is a small plain object,** with functions that make it from the documents of each format. Weather from elsewhere can be drawn too.
- **Output is SVG as text, and the same image as plain data,** since no browser can draw SVG in a web worker. Both are written from the same elements. With them come the pixel that lies on the place, and a key that is the same for the same image, for a cache. For areas it is plain data: colors, widths, dashes and a label.
- **A style, `awc` or `icao`,** which does not depend on the format. `awc` comes first. Single settings, such as degrees Celsius, can be changed.
- **PIREPs first.** No library was found that draws them, while `metar-plot` draws stations.
- **A PIREP shows all of its hazards** next to each other: turbulence, wind shear and icing, each with its strongest layer. AWC only draws the worst one. An intensity that is missing or not known is gray and dashed, and never drawn as none.
- **The convention for PIREPs is that of the map of AWC:** the shapes, the order of the colors, `HVY` icing as severe, and all that can be extreme as extreme.
- **A station plot has the layout of AWC,** and its three sets of units. Wind barbs are longer than there, so that the texts do not hide them.
- **Weather is drawn by the symbols of WMO** for present weather, which are drawn here and not copied. It has room for two groups; 1 of 5,076 METARs had three.
- **Calm is a ring and variable wind a dashed ring.** AWC has the same circle for both.
- **No icing that AWC infers is paler** than what the pilot says, which goes before it. `NEGclr` came with aircraft that seemed clear of clouds: 5 of 590 reports, in one of which the pilot said it too.
- **Areas have one color for each hazard,** near to those of AWC. The edge of a SIGMET is solid, and that of a G-AIRMET dashed and thinner. The text has the hazard and its heights, so that the color is not the only sign.
- **Convective SIGMETs come and go,** with a hazard that the schema does not mention, `CONV`, and their movement in degrees. `MOV FROM 240` is 60, so it is where they move to.
- **The style `icao` is functions of its own,** `icaoSymbol` and `icaoStyle`, and not an option of the others: the charts have other things on them, and no PIREPs or stations. Checked against model SN and the model charts of WMO-No. 49, Volume II, edition 2018 with the update of 2021, which has the same symbols as Annex 3 of ICAO, edition 18.
  - One color and no fillings. A flyer of ICAO suggests colors for the forecasts of the World Area Forecast System, but it could not be found any more.
  - The sheet has nothing for space weather, and only the cyclone of the northern hemisphere.
  - A scalloped edge needs the positions in pixels, so it is a function for paths, and not a part of the style.
- **Artwork:** WorldWeatherSymbols of the OGC has 541 symbols of WMO and ICAO under CC BY 4.0, which needs attribution. For icing and turbulence it has only moderate and severe, so the others are drawn here. The icons of AWC are not copied.

## IWXXM

- It covers METAR, SPECI, TAF, SIGMET, AIRMET, and advisories for volcanic ash, tropical cyclones and space weather. AWC sends METAR, TAF and SIGMET in it, all marked as not operational.
- **Generated whole, with its GML and AIXM,** as `aixm-ts` does with GML, for the same reason: the elements of a schema that extends GML are not assignable to the types of `@gml-ts/gml32`. The parser is 10 MB of TypeScript, of which an application only gets what it uses: see the README of `iwxxm-parser`.
  - WMO has a smaller GML of its own, `gmliwxxm.xsd`. It saves a third, but does not have the empty `validTime` that nearly every document has, and gives 32 warnings more.
  - It takes over a minute to generate, nearly all of it for the parser.
- **Why a value is missing is kept,** with the option `nilAttributes` of `@xmlez/xsd-codegen`: nothing of significance is not the same as unknown.
- Its schemas state no license that was found, so they are downloaded and checked against a hash, not copied. The same goes for the 29 examples of WMO: all are read with nothing reported, but that is not a test in this repository.
- **The IWXXM of AWC is poorer than its XML,** so the README says to use the XML for reports of AWC. Compared for 227 METARs and 773 periods of TAFs, on December 26, 2026:
  - Not in IWXXM: a clear sky and `CAVOK` in a METAR; cumulonimbus, calm wind, vertical visibility, `PROB40` and the end of `BECMG` in a TAF.
  - Not as the schemas have it: several reports or layers in one element, or a report in none; a SIGMET of the United States without what is required.
  - Wrong: longitude before latitude in a METAR, a visibility in a TAF times a hundred, and `VRB` as 0 degrees.
- **It is repaired only where nothing has to be guessed,** and so that a repair does no harm once AWC corrects its document, as far as that can be known. `check:live` compares both formats to find out.
- **One correction of the schema:** `timeIndicator` of a SIGMET becomes optional.
- **`hazard` has the same codes everywhere,** those of SIGMETs, so that one style takes the features of SIGMETs, advisories and forecasts.
- **Older versions are converted to 2025-2,** in the document, before it is read. ICAO wants only 2023-1 and later to be exchanged [since November 2025](https://www.icao.int/sites/default/files/APAC/Meetings/2026/2026%20MET%20SG-30/3.%20Working%20Papers/WP18_AI5_HKG_LATEST-STATUS-OF-IWXXM.pdf), but on December 31, 2026 the public server of the National Weather Service still had reports of that year in 3.0, 2021-2 and 2023-1. Of a sample of 339 files, two were in 2025-2.
  - A parser for each version was the other way. Each one is another 10 MB of TypeScript, 3.0 needs another copy of AIXM, and an application would have to know the types of all of them.
  - It was tried with the 283 of these files that are older, which have ten kinds of reports. All are read, and three have something that 2025-2 has no place for. Of the 80 examples of WMO, 70 are read in full. The rest only lose what the README lists.
  - Nothing is guessed: which regions have which intensity, or which analysis and forecast of a SIGMET belong together when there are several. The repairs for AWC are not made to older reports, since AWC was only seen to send 2025-2.
  - 2.1 is not converted. Its structure is another one, and all that was found in it was from 2019 and 2020.
- **Links in a document are followed.** A space weather advisory has regions that stay affected as a link to those before.
- **Areas around the earth or a pole** are in the examples of WMO for space weather, and so is half of the earth for the side of the day. A center of `9999 9999` is left out and reported.
- **Splines go through all of their positions,** and the directions of their ends are not used, since the example of WMO has placeholders for them.
- **The significant weather forecast was only tried with the example of WMO.** Real ones need an account for SADIS or WIFS, and the test data of the Met Office could not be downloaded.
- **Notices of volcano observatories and concentrations of ash were only tried with the examples of WMO,** too. Looked for on December 31, 2026: the centers in London and Toulouse want a registration, the notices of the United States are public as text only, and the folder for their IWXXM refuses access.
  - A notice has no place for its ash cloud, only a height, so the volcano has it. The schema has `ElevatedLevel` for it.
  - The areas of ash are in each other, by the flyer of ICAO of March 30, 2026: each is where there is at least so much. The example of WMO has the highest first, which a map would hide under the others, so they are sorted.
- **Holes in areas are kept.** They were filled and reported before, but a hole in an area of ash has less than 0.2 mg/m³, by the same flyer. One that crosses the antimeridian is cut there, so that it touches the edge of both parts.
- **`symbols` has no colors for concentrations of ash,** since ICAO has none: the flyer says that its colors are only for contrast.
- **Not converted to GeoJSON:** the trends of a METAR.

## Order

All five steps were released together, as 0.1.0 of every package, on December 27, 2026. Open work is in the issues.

1. **AWC** (done)**:** `awc`, `awc-parser` and `request`, for METAR, TAF, SIGMET, G-AIRMET, PIREP and stations.
   - Done when every report of the cache files is read with nothing reported, and written back to a document that reads the same.
2. **GeoJSON** (done)**:** `geojson` for all six, and `derive` with flight category and ceiling.
   - Done when the flight category that is calculated is that of AWC for all current METARs, or each difference is explained.
3. **Symbols** (done)**:** PIREPs, then station plots and wind barbs, then styles of areas, in the style `awc`.
4. **IWXXM** (done)**:** types, parser, and GeoJSON for METAR, SPECI, TAF, SIGMET and AIRMET.
5. **The style `icao`** (done)**:** symbols and styles of the international charts, and GeoJSON for the advisories and the significant weather forecast.

The documentation site came with that release.

## Decisions

Made on December 26, 2026:

- **SIGMET:** only the endpoint `sigmet`. It had as many reports as `airsigmet` and `isigmet` together, but they were not compared one by one.
- **XML only,** not the JSON of AWC, since a published schema is what makes the types reliable.
- **The mismatches are not reported to AWC.** They are corrected here.
