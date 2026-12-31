---
"@avwx-ts/iwxxm-parser": patch
---

`parseIwxxm` says which version of IWXXM a report in a bulletin has when it cannot read it. `onReport`, or the error with `errors: "throw"`, only had `missing required value` before.
