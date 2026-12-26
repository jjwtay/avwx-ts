# @avwx-ts/geojson

Converts aviation weather to [GeoJSON](https://datatracker.ietf.org/doc/html/rfc7946), with typed properties whose names have the unit. It takes the documents that [`@avwx-ts/awc-parser`](../awc-parser) gives.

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

| Function            | Properties          | Geometry                                |
| ------------------- | ------------------- | --------------------------------------- |
| `metarsToGeoJson`   | `MetarProperties`   | A point                                 |
| `tafsToGeoJson`     | `TafProperties`     | A point for each period of the TAF      |
| `pirepsToGeoJson`   | `PirepProperties`   | A point                                 |
| `sigmetsToGeoJson`  | `SigmetProperties`  | An area, or a line                      |
| `gairmetsToGeoJson` | `GairmetProperties` | An area, or a line for a freezing level |
| `stationsToGeoJson` | `StationProperties` | A point                                 |

`product` tells the properties apart when several are in one collection. A property is only there when the report has it.

## What to know

- **Periods of a TAF are not merged.** Each has the times `validFrom` and `validTo`. One with a `change` of `BECMG`, `TEMPO` or `PROB` only has what changes, so it often has no `flightCategory`.
- **The flight category and the ceiling are calculated** by [`@avwx-ts/derive`](../derive), in the same way for METARs and TAFs.
- **Altitudes of G-AIRMETs** are numbers, `"SFC"` for the surface or `"FZL"` for the freezing level.
- **Areas are closed and counterclockwise.** One that crosses the antimeridian becomes a `MultiPolygon` with a part on each side.
- **Altitudes are properties,** and not in the coordinates, which GeoJSON has in meters.
- **A station with only one coordinate** has a 0 for the other, since the Aviation Weather Center leaves out zeros there.

## What is left out

A report without a position has no feature. About 4 stations in 100 have none, and some of them send METARs. `onReport` is told of each, and of altitudes that are not known:

```ts
metarsToGeoJson(response, {
  onReport: ({ path, message }) => console.warn(path, message),
});
```

These are left out without a report: the flags of a METAR, its precipitation, snow, and its lowest and highest temperatures, the temperatures and the remarks of a TAF, and the vertical gusts of a PIREP. The raw text has them.
