# Getting started

```sh
npm install @avwx-ts/request @avwx-ts/awc-parser @avwx-ts/geojson @avwx-ts/symbols @xmlez/adapter-sax
```

This gets two airports, and draws a station plot for each:

```ts
import { parseMetars } from "@avwx-ts/awc-parser/metar";
import { metarsToGeoJson } from "@avwx-ts/geojson/awc";
import { getMetarUrl } from "@avwx-ts/request";
import { stationSymbol } from "@avwx-ts/symbols";
import { saxAdapter } from "@xmlez/adapter-sax";

const response = await fetch(getMetarUrl({ ids: ["KJFK", "EGLL"] }));
if (response.status !== 204) {
  const { features } = metarsToGeoJson(parseMetars(await response.text(), saxAdapter));
  for (const { geometry, properties } of features) {
    const { svg, anchor } = stationSymbol(properties, { units: "aviation" });
    console.log(properties.stationId, properties.flightCategory, geometry.coordinates, anchor, svg);
  }
}
```

- **Status 204** has no document. AWC answers with it when there are no reports.
- **In a web page,** requests to AWC are blocked, since it does not allow those of
  other sites. [Send them through a server of your own](/packages/request#a-web-page-needs-a-server-in-between).
- **For many reports,** use [the cache files](/packages/request#all-reports) and not the API.
- **An adapter** parses the XML. [Which one to use](/packages/awc-parser) depends on where your code runs.

## Put it on a map

A symbol is an SVG with the pixel that lies on the place, its `anchor`. This makes an
image that every map library can use:

```ts
const url = `data:image/svg+xml,${encodeURIComponent(svg)}`;
```

`key` is the same for the same image. Use it to load each image only once.

Areas have a style instead, as plain data:

```ts
import { parseSigmets } from "@avwx-ts/awc-parser/sigmet";
import { sigmetsToGeoJson } from "@avwx-ts/geojson/awc";
import { sigmetStyle } from "@avwx-ts/symbols";

const { features } = sigmetsToGeoJson(parseSigmets(xml, saxAdapter));
features.map(({ properties }) => sigmetStyle(properties)); // color, width, dashes, fillOpacity, text, label
```

[Symbols](/guide/symbols) shows what they look like.

## When something cannot be read

Parsers and converters go on, and tell `onReport` what they left out. Look at it while you
develop: without it, you do not find out.

```ts
const onReport = ({ path, message }: { readonly path: string; readonly message: string }) =>
  console.warn(path, message);

metarsToGeoJson(parseMetars(xml, saxAdapter, { onReport }), { onReport });
```
