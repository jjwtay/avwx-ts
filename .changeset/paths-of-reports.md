---
"@avwx-ts/iwxxm-parser": patch
---

The index in the path of an error or a report counts the elements with the same name, also where elements of several names can be in any order. The second `pos` of a ring is now `pos[1]`, also when a `pointProperty` is before it, which was counted too. What is read and written stays the same.
