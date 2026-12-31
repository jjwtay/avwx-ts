---
"@avwx-ts/iwxxm": minor
"@avwx-ts/iwxxm-parser": minor
"@avwx-ts/geojson": minor
---

`parseIwxxm` gives the raw text of the reports of the Aviation Weather Center, which writes it in a comment, as `rawText` of each report. The features of `@avwx-ts/geojson/iwxxm` have it too. Weather that is not in it, such as hail from `GRID29013KT`, is left out of METARs and TAFs and told to `onReport`, as it is for the XML of AWC.
