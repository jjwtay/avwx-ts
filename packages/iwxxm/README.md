# @avwx-ts/iwxxm

TypeScript types for [IWXXM](https://github.com/wmo-im/iwxxm) 2025-2, the XML for aviation weather of ICAO and WMO: METAR, SPECI, TAF, SIGMET, AIRMET, advisories for volcanic ash, tropical cyclones and space weather, and more. Types only: there is no runtime code. [`@avwx-ts/iwxxm-parser`](../iwxxm-parser) reads and writes documents with them.

```sh
npm install @avwx-ts/iwxxm
```

```ts
import type { IwxxmReport, METAR } from "@avwx-ts/iwxxm";

const isMetar = (report: IwxxmReport): report is METAR => report.kind === "METAR";
```

The types are generated from the schemas, with those of AIXM 5.1.1, GML 3.2.1, METCE and Observations and Measurements that they use. The names are those of the documents. `IwxxmReport` is any report, and `IwxxmDocument` what `parseIwxxm` gives. That also reads IWXXM 3.0, 2021-2 and 2023-1, and converts them to these types.

- **A value that is missing says why:** `{ nil: true, nilReason: "…/nothingOfOperationalSignificance" }` in place of the value. Check for `"nil" in value` first.
- **`timeIndicator` of a SIGMET can be missing,** other than in the schema, since the SIGMETs of the United States do not have it.
- **Elements that have the name of another** have a prefix in their `kind`, such as `aixm:Surface`.

The schemas have terms of their own: see [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).
