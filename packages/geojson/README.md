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

| Function           | Properties         | Geometry                                                                               |
| ------------------ | ------------------ | -------------------------------------------------------------------------------------- |
| `metarsToGeoJson`  | `MetarProperties`  | A point                                                                                |
| `tafsToGeoJson`    | `TafProperties`    | A point for each period of the TAF                                                     |
| `sigmetsToGeoJson` | `SigmetProperties` | An area for now, and one for later; a point when only the center of a cyclone is known |
| `airmetsToGeoJson` | `AirmetProperties` | An area                                                                                |

`product` tells the properties apart when several are in one collection. A property is only there when the report has it.

## What to know

- **Periods of a TAF are not merged.** Each has the times `validFrom` and `validTo`. One with a `change` of `BECMG`, `TEMPO` or `PROB` only has what changes, so it often has no `flightCategory`.
- **The flight category and the ceiling are calculated** by [`@avwx-ts/derive`](../derive), in the same way for METARs and TAFs.
- **Altitudes of G-AIRMETs** are numbers, `"SFC"` for the surface or `"FZL"` for the freezing level.
- **Areas are closed and counterclockwise.** One that crosses the antimeridian becomes a `MultiPolygon` with a part on each side.
- **Altitudes are properties,** and not in the coordinates, which GeoJSON has in meters.
- **A station with only one coordinate** has a 0 for the other, since the Aviation Weather Center leaves out zeros there.

- **IWXXM has no raw text,** so its features do not have it. Its units are converted and rounded, such as meters per second to whole knots.
- **A SIGMET of IWXXM can have several features:** one for each area, and those with `expectedAt` are where the hazard is expected at that time.

## What is left out

A report without a position has no feature. About 4 stations in 100 have none, and some of them send METARs. `onReport` is told of each, and of altitudes that are not known:

```ts
metarsToGeoJson(response, {
  onReport: ({ path, message }) => console.warn(path, message),
});
```

These are left out without a report: the flags of a METAR, its precipitation, snow, and its lowest and highest temperatures, the temperatures and the remarks of a TAF, and the vertical gusts of a PIREP. The raw text has them.

Of IWXXM, the trends, the runway visual ranges, the state of the sea and the recent weather of a METAR are left out, and the temperatures of a TAF. Its advisories have no functions yet.
