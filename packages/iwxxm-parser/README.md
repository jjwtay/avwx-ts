# @avwx-ts/iwxxm-parser

Parses [IWXXM](https://github.com/wmo-im/iwxxm) 2025-2, the XML for aviation weather of ICAO and WMO, into typed objects, and writes them as XML. Reports of [older versions](#older-versions) are converted.

```sh
npm install @avwx-ts/iwxxm-parser @xmlez/adapter-sax
```

```ts
import { parseIwxxm } from "@avwx-ts/iwxxm-parser";
import { saxAdapter } from "@xmlez/adapter-sax";

const { reports } = parseIwxxm(xml, saxAdapter);
for (const report of reports) {
  if (report.kind === "TAF") {
    report.baseForecast?.MeteorologicalAerodromeForecast?.prevailingVisibility;
  }
}
```

It reads a bulletin, or a report on its own. To put reports on a map, [`@avwx-ts/geojson`](../geojson) has them with simple properties. The adapters are those of [`@avwx-ts/awc-parser`](../awc-parser).

## One kind of report, and writing

`@avwx-ts/iwxxm-parser/elements` has a parse and a build function for each element, such as `parseMETAR` and `buildMeteorologicalBulletin`. In an application, `parseMETAR` alone is about 50 kB compressed, and `parseIwxxm`, which has all kinds, about 147 kB.

```ts
import { parseMETAR } from "@avwx-ts/iwxxm-parser/elements";

const metar = parseMETAR(xml, saxAdapter);
```

These throw at the first error, unless the option `errors` says otherwise.

## Older versions

Many services still send older versions. **`parseIwxxm` converts reports of IWXXM 3.0, 2021-2 and 2023-1 to 2025-2,** so that an application only has to know one. `convertedFrom` is the version that a report had:

```ts
const [report] = parseIwxxm(xml, saxAdapter).reports;
report.convertedFrom; // "3.0", or undefined for a report of 2025-2
```

Most is the same in all of them. What 2025-2 has no place for is left out, and [told to `onReport`](#what-cannot-be-read):

- the state of the runways in a METAR, and the color code in an advisory for volcanic ash,
- the intensity of space weather without regions. When an advisory has several effects with different intensities, the regions are left out too, since nothing says which intensity they have,
- which cyclone or volcano is meant in a SIGMET of 3.0 that is about two of them,
- what is observed in an advisory for a tropical cyclone of 3.0, since 2025-2 needs to know how the intensity changes.

A report is written as 2025-2, also when it was converted. With `olderVersions: false`, only 2025-2 is read. For the functions of `/elements`, `convertingAdapter(saxAdapter)` converts; its documentation has all that differs.

## IWXXM of the Aviation Weather Center

**For the reports of the Aviation Weather Center (AWC) of the United States, use [`@avwx-ts/awc-parser`](../awc-parser) and its own XML.** It marks its IWXXM as a test that is not for operational use, and that has less in it. On December 26, 2026, it did not say:

- that the sky is clear in a METAR, or that it is `CAVOK`: this looks the same as a sky that is not known,
- that clouds are cumulonimbus in a TAF, how far one can see up in a hidden sky, that the wind is calm, or when a gradual change is complete,
- that a probability is 40: it says 30.

It also differs from the schemas, and has some values that are wrong, such as a visibility in a TAF that is a hundred times too large, and a longitude in the place of the latitude in a METAR. `parseIwxxm` repairs what can be repaired without guessing. For the functions of `/elements`, `repairingAdapter(saxAdapter)` does the same; its documentation has the list.

A report that was repaired is written as it is then. To read it again, use `repairs: false`, or it is changed a second time.

## What cannot be read

A value that does not fit the types is left out, and so is an element that they do not have. `onReport` is told of each:

```ts
parseIwxxm(xml, saxAdapter, {
  onReport: ({ path, message }) => console.warn(path, message),
});
```

With `errors: "throw"`, a value that does not fit throws an `XmlDataError` instead.

A report of a version that is not read, such as 2.1, throws when it is the whole document. In a bulletin it is left out, so that `reports` can be empty, and `onReport` is told which version it has:

```text
/MeteorologicalBulletin/meteorologicalInformation[0]
expected a report of <http://icao.int/iwxxm/2025-2>, got <{http://icao.int/iwxxm/2.1}TAF>
```

## The raw text

IWXXM has no element for the text that a report was made from, but AWC writes it in a comment. `parseIwxxm` gives it as `rawText` of the report:

```ts
const [report] = parseIwxxm(xml, saxAdapter).reports;
report.rawText; // "METAR KJFK 262251Z 23014KT 10SM FEW120 SCT200 BKN250 07/M03 A3033"
```

It is not there for a document without such comments, and for none of its reports when one of them could not be read, since a text could then be that of another report. The functions of `/elements` do not read it, and the build functions do not write it.

The schemas have terms of their own: see [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).
