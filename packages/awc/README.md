# @avwx-ts/awc

TypeScript types for the XML of the [Aviation Weather Center](https://aviationweather.gov/data/api/) of the United States. Types only: there is no runtime code. [`@avwx-ts/awc-parser`](../awc-parser) reads and writes documents with them.

```sh
npm install @avwx-ts/awc
```

Each product has an entry point: `metar`, `taf`, `pirep`, `sigmet`, `gairmet` and `station`.

```ts
import type { METAR } from "@avwx-ts/awc/metar";

const isWindy = (metar: METAR): boolean => (metar.wind_speed_kt ?? 0) > 25;
```

The names are those of the documents. The types are generated from the schemas of AWC with corrections, since what it sends differs from them. The largest are for G-AIRMETs, which have other names than their schema: `roughly_the_number_of_hours_between_the_issue_time_and_the_valid_time` is what the schema calls `forecastHour`.
