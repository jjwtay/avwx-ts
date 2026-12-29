<h1 align="center">
  <!-- One image with its own background: a <picture> follows the color scheme of the system, which can differ from the theme of GitHub. -->
  <img src="docs/public/logo-banner.svg" alt="avwx-ts" height="120">
</h1>

Typed libraries for aviation weather: METAR, TAF, PIREP, SIGMET and G-AIRMET, in the XML of the Aviation Weather Center and in IWXXM.

| Package                                          | What it is                                                                                                   |
| ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------ |
| [`@avwx-ts/awc-parser`](packages/awc-parser)     | Parses and builds the XML of the Aviation Weather Center                                                     |
| [`@avwx-ts/geojson`](packages/geojson)           | Converts the reports to GeoJSON, with typed properties                                                       |
| [`@avwx-ts/derive`](packages/derive)             | Calculates the ceiling, the flight category, the humidity and the wind across a runway                       |
| [`@avwx-ts/request`](packages/request)           | The URLs of its API and its cache files                                                                      |
| [`@avwx-ts/symbols`](packages/symbols)           | Draws PIREPs, station plots, weather and wind barbs as SVG or for a canvas, and styles SIGMETs and G-AIRMETs |
| [`@avwx-ts/iwxxm-parser`](packages/iwxxm-parser) | Parses and builds IWXXM, the XML of ICAO and WMO                                                             |
| [`@avwx-ts/iwxxm`](packages/iwxxm)               | Types for IWXXM                                                                                              |
| [`@avwx-ts/awc`](packages/awc)                   | Types for its XML                                                                                            |

```ts
import { parseMetars } from "@avwx-ts/awc-parser/metar";
import { metarsToGeoJson } from "@avwx-ts/geojson/awc";
import { getMetarUrl } from "@avwx-ts/request";
import { saxAdapter } from "@xmlez/adapter-sax";

const response = await fetch(getMetarUrl({ ids: ["KJFK", "EGLL"] }));
const { features } = metarsToGeoJson(parseMetars(await response.text(), saxAdapter));
features.map(({ properties }) => `${properties.stationId}: ${properties.flightCategory}`);
```

The [documentation](https://jjwtay.github.io/avwx-ts/) has guides, a gallery of the symbols and the API reference. The [plan](PLAN.md) has the scope and the order. Nothing here is official, and nothing replaces a weather briefing.

## Development

Needs Node.js 24.

```sh
npm install
npm run check       # generated code, formatting, lint, types, tests, build and documentation
npm run docs:dev    # the documentation site, on your computer
npm run check:live  # reads all current reports of AWC
```

`schemas/` holds unmodified copies of the schemas of AWC, which are in the public domain. `scripts/generate/` has the corrections.

[AGENTS.md](AGENTS.md) has the conventions. Releases are versioned with [changesets](https://github.com/changesets/changesets).

## License

[MIT](LICENSE)
