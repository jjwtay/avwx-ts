---
"@avwx-ts/geojson": patch
---

The areas of IWXXM are also converted when they are in `gml:polygonPatches`, as some services write them. SIGMETs, AIRMETs and advisories with such areas had no geometry before, and were left out.
