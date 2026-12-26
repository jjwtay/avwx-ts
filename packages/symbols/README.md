# @avwx-ts/symbols

Draws the symbols of aviation weather as SVG text, for any map or page. So far it draws PIREPs: turbulence, low-level wind shear and icing. It has no dependencies.

```sh
npm install @avwx-ts/symbols
```

```ts
import { pirepSymbol } from "@avwx-ts/symbols";

const symbol = pirepSymbol({
  turbulence: [{ intensity: "LGT-MOD", type: "CHOP" }],
  icing: [{ intensity: "TRC", type: "RIME" }],
});
symbol.label; // "Light to moderate turbulence, trace icing"
symbol.svg; // "<svg xmlns=..."
symbol.anchor; // [32, 16], the pixel that lies on the place
symbol.key; // the same for the same image, for a cache
```

The properties of the features of `pirepsToGeoJson` of [`@avwx-ts/geojson`](../geojson) can be given as they are.

## What it draws

| Color   | Turbulence                       | Icing                   |
| ------- | -------------------------------- | ----------------------- |
| Blue    | `NEG`                            | `NEG`, `NEGclr`         |
| Green   | `SMTH-LGT`, `LGT`                | `TRC`, `TRC-LGT`, `LGT` |
| Orange  | `LGT-MOD`, `MOD`                 | `LGT-MOD`, `MOD`        |
| Red     | `MOD-SEV`, `SEV`, and wind shear | `MOD-SEV`, `HVY`, `SEV` |
| Magenta | `MOD-EXTM`, `SEV-EXTM`, `EXTM`   |                         |
| Gray    | Missing, or not known            | Missing, or not known   |

- **The convention is that of the Aviation Weather Center,** with drawings of our own. Every intensity has its own shape too, except that `HVY` is drawn as `SEV`, and all that can be extreme as `EXTM`.
- **All hazards are drawn, next to each other,** each with its strongest layer. The image is as many times wider.
- **An intensity that is missing or not known is dashed.** It is never drawn as none.
- **A report of neither** is an aircraft.

`size` is the height in pixels, 32 if not given. `colors` replaces single colors, such as `{ halo: "#000" }`.
