# @avwx-ts/awc-parser

Parses the XML of the [Aviation Weather Center](https://aviationweather.gov/data/api/) (AWC) of the United States into typed objects, and writes them as XML: METAR, TAF, PIREP, SIGMET, G-AIRMET and stations.

```sh
npm install @avwx-ts/awc-parser @xmlez/adapter-sax
```

```ts
import { parseMetars } from "@avwx-ts/awc-parser/metar";
import { saxAdapter } from "@xmlez/adapter-sax";

const { data } = parseMetars(xml, saxAdapter);
data.METAR?.map((metar) => `${metar.station_id}: ${metar.temp_c} °C`);
```

An adapter parses the XML. `@xmlez/adapter-sax` is the fastest and needs Node.js 22 or a browser, `@xmlez/adapter-domparser` uses the `DOMParser` of a browser, and `@xmlez/adapter-fast-xml-parser` works in older versions of Node.js.

| Entry point | Functions                        | Reports in            |
| ----------- | -------------------------------- | --------------------- |
| `/metar`    | `parseMetars`, `buildMetars`     | `data.METAR`          |
| `/taf`      | `parseTafs`, `buildTafs`         | `data.TAF`            |
| `/pirep`    | `parsePireps`, `buildPireps`     | `data.AircraftReport` |
| `/sigmet`   | `parseSigmets`, `buildSigmets`   | `data.SIGMET`         |
| `/gairmet`  | `parseGairmets`, `buildGairmets` | `data.GAIRMET`        |
| `/station`  | `parseStations`, `buildStations` | `data.Station`        |

## What to know of the data

- **No reports, no document:** AWC answers with status 204 and an empty body. Do not parse that.
- **Errors:** when AWC answers with an error, such as for a missing parameter, an `AwcError` is thrown, whose `errors` has the texts. It is exported by `@avwx-ts/awc-parser`.
- **SIGMETs** are those of the endpoint `sigmet`, which has all. `airsigmet` and `isigmet` have other documents.
- **Altitudes of G-AIRMETs are text,** as AWC writes them: a number, `SFC`, `FZL`, or `null00`, `-1` and nothing where there is none.
- **A station without a latitude, a longitude or an elevation** most likely has a zero there, which AWC leaves out.

## What cannot be read

A value that does not fit the types is left out, and so is an element that they do not have. `onReport` is told of each:

```ts
parseMetars(xml, saxAdapter, {
  onReport: ({ path, message }) => console.warn(path, message),
});
```

With `errors: "throw"`, a value that does not fit throws an `XmlDataError` instead.
