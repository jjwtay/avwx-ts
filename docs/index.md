---
layout: home

hero:
  name: avwx-ts
  text: Aviation weather for TypeScript
  tagline: Parsers, GeoJSON and map symbols for METAR, TAF, PIREP, SIGMET and more, from the Aviation Weather Center and in IWXXM.
  image:
    src: /logo.svg
    alt: The logo of avwx-ts, a wind barb
  actions:
    - theme: brand
      text: Get started
      link: /guide/getting-started
    - theme: alt
      text: See the symbols
      link: /guide/symbols
    - theme: alt
      text: View on GitHub
      link: https://github.com/jjwtay/avwx-ts

features:
  - title: Parse
    details: Typed objects from the XML of the Aviation Weather Center, with its differences from its own schemas corrected. What cannot be read is reported, never lost silently.
    link: /packages/awc-parser
    linkText: "@avwx-ts/awc-parser"
  - title: GeoJSON
    details: Reports as features, with typed properties whose names have the unit, such as windSpeedKt. The same for both formats.
    link: /packages/geojson
    linkText: "@avwx-ts/geojson"
  - title: Symbols
    details: PIREPs, station plots, weather and wind barbs as SVG or for a canvas, and styles for areas, in the conventions of the Aviation Weather Center and of ICAO. For any map.
    link: /packages/symbols
    linkText: "@avwx-ts/symbols"
  - title: IWXXM
    details: Parses and builds IWXXM 2025-2, the XML of ICAO and WMO, for reports of the whole world.
    link: /packages/iwxxm-parser
    linkText: "@avwx-ts/iwxxm-parser"
  - title: Requests
    details: The URLs of the API and the cache files of the Aviation Weather Center.
    link: /packages/request
    linkText: "@avwx-ts/request"
  - title: Flight category
    details: The ceiling, and VFR, MVFR, IFR or LIFR, from plain objects. The humidity and the wind across a runway too.
    link: /packages/derive
    linkText: "@avwx-ts/derive"
---
