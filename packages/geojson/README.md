# @avwx-ts/geojson

Converts aviation weather to [GeoJSON](https://datatracker.ietf.org/doc/html/rfc7946), with typed properties whose names have the unit. It takes the documents that [`@avwx-ts/awc-parser`](../awc-parser) and [`@avwx-ts/iwxxm-parser`](../iwxxm-parser) give, and the properties are the same for both.

```sh
npm install @avwx-ts/geojson @avwx-ts/awc-parser @xmlez/adapter-sax
```

```ts
import { parseMetars } from "@avwx-ts/awc-parser/metar";
import { metarsToGeoJson } from "@avwx-ts/geojson/awc";
import { saxAdapter } from "@xmlez/adapter-sax";

const { features } = metarsToGeoJson(parseMetars(xml, saxAdapter));
const [{ geometry, properties }] = features;
properties.flightCategory; // "VFR"
properties.windSpeedKt; // 14
```

`@avwx-ts/geojson/awc` has these functions:

| Function            | Properties          | Geometry                                |
| ------------------- | ------------------- | --------------------------------------- |
| `metarsToGeoJson`   | `MetarProperties`   | A point                                 |
| `tafsToGeoJson`     | `TafProperties`     | A point for each period of the TAF      |
| `pirepsToGeoJson`   | `PirepProperties`   | A point                                 |
| `sigmetsToGeoJson`  | `SigmetProperties`  | An area, or a line                      |
| `gairmetsToGeoJson` | `GairmetProperties` | An area, or a line for a freezing level |
| `stationsToGeoJson` | `StationProperties` | A point                                 |

`@avwx-ts/geojson/iwxxm` has these, which take what `parseIwxxm` gives and only convert the reports of their kind:

| Function                             | Properties                           | Geometry                                                                               |
| ------------------------------------ | ------------------------------------ | -------------------------------------------------------------------------------------- |
| `metarsToGeoJson`                    | `MetarProperties`                    | A point                                                                                |
| `tafsToGeoJson`                      | `TafProperties`                      | A point for each period of the TAF                                                     |
| `sigmetsToGeoJson`                   | `SigmetProperties`                   | An area for now, and one for later; a point when only the center of a cyclone is known |
| `airmetsToGeoJson`                   | `AirmetProperties`                   | An area                                                                                |
| `volcanicAshAdvisoriesToGeoJson`     | `VolcanicAshAdvisoryProperties`      | A point for the volcano, and areas for the ash                                         |
| `volcanoObservatoryNoticesToGeoJson` | `VolcanoObservatoryNoticeProperties` | A point for the volcano, and an area for ash that the wind lifts again                 |
| `volcanicAshConcentrationsToGeoJson` | `VolcanicAshConcentrationProperties` | A point for the volcano, and an area for each concentration of ash                     |
| `tropicalCycloneAdvisoriesToGeoJson` | `TropicalCycloneAdvisoryProperties`  | Points for the center now and later, and areas for its cumulonimbus                    |
| `spaceWeatherAdvisoriesToGeoJson`    | `SpaceWeatherAdvisoryProperties`     | An area for each region                                                                |
| `significantWeatherToGeoJson`        | `SignificantWeatherProperties`       | Areas, lines for jet streams, and points for the wind on them and for places           |

`product` tells the properties apart when several are in one collection. A property is only there when the report has it.

## What to know

- **Periods of a TAF are not merged.** Each has the times `validFrom` and `validTo`. One with a `change` of `BECMG`, `TEMPO` or `PROB` only has what changes, so it often has no `flightCategory`.
- **The flight category and the ceiling are calculated** by [`@avwx-ts/derive`](../derive), in the same way for METARs and TAFs.
- **Altitudes of G-AIRMETs** are numbers, `"SFC"` for the surface or `"FZL"` for the freezing level.
- **Areas are closed and counterclockwise.** One that crosses the antimeridian becomes a `MultiPolygon` with a part on each side. A hole in an area of IWXXM is a hole in the polygon.
- **Altitudes are properties,** and not in the coordinates, which GeoJSON has in meters.
- **A station with only one coordinate** has a 0 for the other, since the Aviation Weather Center leaves out zeros there.

- **IWXXM only has the raw text** when it is in a comment, as the Aviation Weather Center writes it. Its units are converted and rounded, such as meters per second to whole knots.
- **A SIGMET of IWXXM can have several features:** one for each area, and those with `expectedAt` are where the hazard is expected at that time.
- **`hazard` says what a feature is,** with the same codes for SIGMETs, advisories and forecasts, such as `TURB`, `ICE`, `VA` or `TC`. `qualifier` is how strong it is, or its name.
- **Features of an advisory that are expected** have `isForecast`, and all but the volcano have `validAt`.
- **A notice of a volcano observatory (VONA)** has the aviation color code of the volcano as `colorCode`. It says how high the ash is, but not where, so the point of the volcano has that as `ashTopFtMsl`.
- **Concentrations of ash (QVA) are at least `minConcentrationMgM3`,** and the areas are in each other: where there are at least 5 mg/m³, there are also at least 2. The lowest comes first, so that a map that draws the features in their order shows all of them. A hole has less ash than its area says.
- **The splines of a significant weather forecast** become lines through all of their positions, with more positions in between. The directions that a spline has at its ends are not used.
- **The direction of the wind on a jet stream** is calculated from its axis, since the forecast only has the speed.
- **Areas can go around the earth or a pole,** and the side of the day is half of the earth. An area around a pole goes along the edge of the map at 90 degrees.

The significant weather forecast, the notices of volcano observatories and the concentrations of ash were only tried with the examples of WMO: we found no real ones that are open to everybody.

## What is left out

A report without a position has no feature. About 4 stations in 100 have none, and some of them send METARs. `onReport` is told of each, and of altitudes that are not known:

```ts
metarsToGeoJson(response, {
  onReport: ({ path, message }) => console.warn(path, message),
});
```

Weather that is not in the text of the report is also left out, and told to `onReport`. The Aviation Weather Center seems to find its codes inside of other words too, such as hail (`GR`) in `GRID29013KT`. The document of the parser still has it. This is the same for the IWXXM of the center, whose reports have the text too.

These are left out without a report: the flags of a METAR, its precipitation, snow, and its lowest and highest temperatures, the temperatures and the remarks of a TAF, and the vertical gusts of a PIREP. The raw text has them.

Of IWXXM, the trends, the runway visual ranges, the state of the sea and the recent weather of a METAR are left out, and the temperatures of a TAF. That an advisory expects nothing at a time, or that a volcano has no ash, is only told to `onReport`.
