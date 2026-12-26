# @avwx-ts/symbols

Draws the symbols of aviation weather as SVG text, for any map or page. The styles of SIGMETs and G-AIRMETs are plain data. It has no dependencies.

| Function        | What it draws                                                  |
| --------------- | -------------------------------------------------------------- |
| `pirepSymbol`   | Turbulence, low-level wind shear and icing of a PIREP          |
| `stationSymbol` | A station plot of a METAR, or of a period of a TAF             |
| `weatherSymbol` | Weather such as `-SN BR`                                       |
| `windBarb`      | Wind                                                           |
| `sigmetStyle`   | The style of the area of a SIGMET, as plain data               |
| `gairmetStyle`  | The style of the area or the line of a G-AIRMET, as plain data |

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

## PIREPs

| Color     | Turbulence                       | Icing                   |
| --------- | -------------------------------- | ----------------------- |
| Blue      | `NEG`                            | `NEG`                   |
| Pale blue |                                  | `NEGclr`                |
| Green     | `SMTH-LGT`, `LGT`                | `TRC`, `TRC-LGT`, `LGT` |
| Orange    | `LGT-MOD`, `MOD`                 | `LGT-MOD`, `MOD`        |
| Red       | `MOD-SEV`, `SEV`, and wind shear | `MOD-SEV`, `HVY`, `SEV` |
| Magenta   | `MOD-EXTM`, `SEV-EXTM`, `EXTM`   |                         |
| Gray      | Missing, or not known            | Missing, or not known   |

- **The convention is that of the Aviation Weather Center,** with drawings of our own. Every intensity has its own shape too, except that `HVY` is drawn as `SEV`, and all that can be extreme as `EXTM`.
- **All hazards are drawn, next to each other,** each with its strongest layer. The image is as many times wider.
- **An intensity that is missing or not known is dashed.** It is never drawn as none.
- **`NEGclr` is paler,** since the pilot has not said it: the Aviation Weather Center infers it.
- **A report of neither** is an aircraft.

`size` is the height in pixels, 32 if not given. `colors` replaces single colors, such as `{ halo: "#000" }`.

## Station plots

```ts
import { stationSymbol } from "@avwx-ts/symbols";

const { svg, anchor } = stationSymbol(feature.properties, {
  units: "aviation",
  isSouthern: latitude < 0,
});
```

The layout is that of the Aviation Weather Center:

|        | Left                   | Middle           | Right                                |
| ------ | ---------------------- | ---------------- | ------------------------------------ |
| Top    | Temperature            |                  | Altimeter setting, last three digits |
| Middle | Visibility and weather | Cover of the sky | Ceiling                              |
| Bottom | Dew point              |                  | Station                              |

- **The circle has the color of the flight category:** green for VFR, blue for MVFR, red for IFR, magenta for LIFR, and dark when it is not known.
- **The units** are `us` with Fahrenheit, `aviation` with Celsius, or `metric` with Celsius, kilometers, hectopascals and a ceiling in meters. Otherwise the ceiling is in hundreds of feet.
- **To leave something out,** leave its property out.
- **There is room for two groups of weather.** `label` has all of them.

## Weather and wind

- **Weather** has the symbols of WMO for present weather. More marks are heavier. A code that is not known is a question mark, and unknown precipitation, `UP`, is one too.
- **Wind** points to where it comes from. A half line is 5 knots, a line 10 and a flag 50. A ring is calm, and a dashed ring wind from changing directions. South of the equator the lines are on the other side, with `isSouthern`.
- **`undefined`** is the result when there is no weather, or when the wind is not known.

## Areas

```ts
import { sigmetStyle } from "@avwx-ts/symbols";

sigmetStyle({ hazard: "TURB", qualifier: "SEV", baseFtMsl: 25000, topFtMsl: 39000 });
// {
//   color: "#c2410c",
//   width: 3,
//   dashes: [],
//   fillOpacity: 0.2,
//   text: "SEV TURB\n250-390",
//   label: "SIGMET, severe turbulence, 25,000 to 39,000 ft",
// }
```

- **It is plain data,** and not the style of a map library. `color` is for the edge and the filling.
- **`text` is for the map,** with heights in hundreds of feet. `TOP 450` is up to 45,000 feet, and `ABV 240` above 24,000. A freezing level has its height, such as `080`.
- **The edge** is solid and 3 pixels wide for a SIGMET, and dashed and 2 pixels wide for a G-AIRMET.
- **`colors`** replaces single colors by the kind of the hazard, such as `{ icing: "navy" }`. A hazard that is not known is gray, and in the text.
