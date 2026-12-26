# @avwx-ts/request

Builds the URLs of the API and the cache files of the [Aviation Weather Center](https://aviationweather.gov/data/api/) (AWC) of the United States. It has no dependencies and does not send requests. [`@avwx-ts/awc-parser`](../awc-parser) reads the answers.

```sh
npm install @avwx-ts/request
```

```ts
import { getMetarUrl, getPirepUrl, getSigmetUrl } from "@avwx-ts/request";

getMetarUrl({ ids: ["KJFK", "EGLL"] });
// "https://aviationweather.gov/api/data/metar?ids=KJFK,EGLL&format=xml"

getPirepUrl({ box: { west: -80, south: 38, east: -72, north: 43 }, age: 3 });
getSigmetUrl({ hazard: "ice" });
```

There are also `getTafUrl`, `getGairmetUrl` and `getStationUrl`.

## A web page needs a server in between

AWC does not allow requests from other sites, so a browser blocks them. Send them to a server of your own that passes them on, and name it as the `base`:

```ts
getSigmetUrl({ base: "/awc" }); // "/awc/api/data/sigmet?format=xml"
```

## All reports

AWC gives at most 400 reports for a request, and allows 100 requests each minute. For more, it asks to use its cache files, which have all current reports:

```ts
import { getCacheUrl } from "@avwx-ts/request";

const { body } = await fetch(getCacheUrl("metar"));
const xml = await new Response(body?.pipeThrough(new DecompressionStream("gzip"))).text();
```
