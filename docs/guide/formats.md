# AWC or IWXXM

There are two kinds of XML for the same weather.

|           | XML of AWC                                       | IWXXM                                                    |
| --------- | ------------------------------------------------ | -------------------------------------------------------- |
| Made by   | The Aviation Weather Center of the United States | ICAO and WMO, for weather services everywhere            |
| Reports   | METAR, TAF, PIREP, SIGMET, G-AIRMET and stations | METAR, SPECI, TAF, SIGMET, AIRMET, advisories, forecasts |
| Raw text  | Yes                                              | Only in that of AWC, from a comment                      |
| Structure | Simple                                           | Deep: it uses the schemas of GML, AIXM and others        |
| Parser    | [`awc-parser`](/packages/awc-parser)             | [`iwxxm-parser`](/packages/iwxxm-parser)                 |

**Use the XML of AWC for the reports of AWC,** also for airports outside of the United
States. It offers IWXXM too, but marks that as a test, and it has less in it:
[what is missing](/packages/iwxxm-parser#iwxxm-of-the-aviation-weather-center).

**Use IWXXM** for the documents of another weather service, and for advisories on volcanic
ash, tropical cyclones and space weather, and for notices of volcano observatories. The types
are those of version 2025-2. Many services still send older versions, which the parser
[converts](/packages/iwxxm-parser#older-versions).

## The same GeoJSON

The features have the same properties for both, so the rest of an application does not have
to know the format. Only the import differs:

```ts
import { metarsToGeoJson } from "@avwx-ts/geojson/awc"; // takes what parseMetars gives
```

```ts
import { metarsToGeoJson } from "@avwx-ts/geojson/iwxxm"; // takes what parseIwxxm gives
```

IWXXM can have several kinds of reports in one document. Each function converts those of its
kind, and `product` tells the features apart.
