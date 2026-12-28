# @avwx-ts/symbols

Draws the symbols of aviation weather as SVG text, and as plain data for a canvas, for any map or page. The styles of areas are plain data. It has no dependencies.

| Function        | What it draws                                                             |
| --------------- | ------------------------------------------------------------------------- |
| `pirepSymbol`   | Turbulence, low-level wind shear and icing of a PIREP                     |
| `stationSymbol` | A station plot of a METAR, or of a period of a TAF                        |
| `weatherSymbol` | Weather such as `-SN BR`                                                  |
| `windBarb`      | Wind                                                                      |
| `sigmetStyle`   | The style of the area of a SIGMET, as plain data                          |
| `gairmetStyle`  | The style of the area or the line of a G-AIRMET, as plain data            |
| `icaoSymbol`    | A symbol of the international charts                                      |
| `icaoStyle`     | The style of an area or a line of the international charts, as plain data |
| `scallopedPath` | The edge of an area of significant weather, as the data of an SVG path    |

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

## On a canvas

A web worker cannot draw SVG. `marks` has the same image as plain data, for a canvas:

```ts
import type { MapSymbol } from "@avwx-ts/symbols";

/** Draws `symbol` with its anchor at `x` and `y`. */
function draw(
  context: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  { marks, anchor }: MapSymbol,
  x: number,
  y: number,
): void {
  for (const mark of marks) {
    context.save();
    context.translate(x - anchor[0], y - anchor[1]);
    context.transform(...mark.transform);
    context.lineCap = "round";
    context.lineJoin = "round";
    context.lineWidth = mark.strokeWidth ?? 0;
    context.strokeStyle = mark.stroke ?? "transparent";
    context.fillStyle = mark.fill ?? "transparent";
    if (mark.type === "text") {
      context.font = mark.font;
      context.textAlign = mark.align;
      context.strokeText(mark.text, mark.x, mark.y);
      context.fillText(mark.text, mark.x, mark.y);
    } else {
      const path = new Path2D(mark.data);
      context.setLineDash(mark.dashes ?? []);
      context.fill(path);
      context.stroke(path);
    }
    context.restore();
  }
}
```

- **The order counts:** the first mark is at the bottom. A path is filled before its lines are drawn, and a text after its edge.
- **For a screen with more pixels,** scale the context before.
- **Colors are as they were given,** and one that is `none` is left out. A canvas does not know `var()`, so give it the color itself.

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

## International charts

```ts
import { icaoStyle, icaoSymbol, scallopedPath } from "@avwx-ts/symbols";

icaoSymbol({ hazard: "VOLCANO", qualifier: "ETNA" })?.svg;

const { edge, text } = icaoStyle({ hazard: "CB", qualifier: "ISOL EMBD", topFtMsl: 45000 });
edge; // "scalloped"
text; // "ISOL EMBD CB\n450\nXXX"
```

They take the properties of SIGMETs, advisories and significant weather forecasts of `@avwx-ts/geojson/iwxxm`, and SIGMETs of `@avwx-ts/geojson/awc`. The convention is the sheet of notations that ICAO and WMO have for flight documentation (model SN), as in WMO-No. 49, Volume II, edition 2018 with the update of 2021. The drawings are our own.

| Hazard                                                      | Area or line     | Symbol                                                                           |
| ----------------------------------------------------------- | ---------------- | -------------------------------------------------------------------------------- |
| `CB` and other clouds, `TS`                                 | Scalloped        |                                                                                  |
| `ICE`                                                       | Scalloped        | For moderate and severe                                                          |
| `TURB`                                                      | Heavy and broken | For moderate and severe                                                          |
| `JETSTREAM`                                                 | Heavy            | The wind on it, with pennants, `FL320`, and `220/400` for where it has 80 knots  |
| `VA`                                                        | Thin             |                                                                                  |
| `TROPOPAUSE`                                                | Thin             | Its height in a frame, or in a pentagon with `extreme` for a high or a low point |
| `FZLVL`                                                     | Thin and broken  | Its height in a frame, such as `0°:100`                                          |
| `VOLCANO`, `TC`, `RDOACT CLD`, `SS`, `DS`, `MTW`, `MT_OBSC` | Scalloped        | Yes                                                                              |
| `SFC_WND`                                                   | Scalloped        | Its speed in knots, in a diamond                                                 |
| Space weather, such as `HF COM`                             | Thin             |                                                                                  |

- **It has one color and no filling,** as on the charts. `color` of `icaoStyle` and `colors` of `icaoSymbol` change it.
- **`undefined`** is the result when the sheet has no symbol, such as for light turbulence, or when the height or the wind to show is not known.
- **The top is over the base** in the text, in hundreds of feet. `XXX` is for one that is not given. The charts have it for what is beyond the heights that they are for.
- **The dot at the foot of a volcano** lies on the place. `anchor` has that.
- **Most maps cannot draw a scalloped edge.** `scallopedPath` makes it from the positions in pixels, for SVG or a canvas. Without it, a plain line still shows the right area.
- **Not from the sheet:** it has nothing for space weather. `isSouthern` puts the pennants on the other side and mirrors the cyclone, which is the custom south of the equator, but the sheet only shows the northern one.
- **Not drawn:** squall lines, fronts, convergence zones and the state of the sea. The marks for where a jet stream changes are not drawn either.
- **PIREPs and stations have no style of their own here.** The sheet has turbulence and icing as moderate and severe only, for which PIREPs have nearly the same shapes, and no station plot. `units: "metric"` has the units used in many countries.
