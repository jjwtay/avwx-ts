---
"@avwx-ts/geojson": patch
---

`metarsToGeoJson` and `tafsToGeoJson` of `/awc` leave out weather that is not in the raw text of the report, and tell `onReport`. The Aviation Weather Center seems to find codes inside of other words, such as hail (`GR`) in `GRID29013KT`, which gave hail at the South Pole.
