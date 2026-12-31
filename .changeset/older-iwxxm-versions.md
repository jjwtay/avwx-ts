---
"@avwx-ts/iwxxm": minor
"@avwx-ts/iwxxm-parser": minor
---

`parseIwxxm` reads IWXXM 3.0, 2021-2 and 2023-1 too, and converts the reports to 2025-2. `convertedFrom` of a report is the version that it had. What 2025-2 has no place for, such as the state of the runways in a METAR, is told to `onReport`. Before, such a report threw, or was left out of a bulletin: use `olderVersions: false` to keep that. `@avwx-ts/iwxxm-parser/elements` has `convertingAdapter` for its functions, and `@avwx-ts/iwxxm` the type `OlderIwxxmVersion`.
