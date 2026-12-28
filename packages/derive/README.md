# @avwx-ts/derive

Calculates what aviation weather does not say itself: the ceiling, the flight category of the National Weather Service of the United States, the relative humidity, and the wind along and across a runway. It takes plain objects, so the weather can come from anywhere, and has no dependencies.

```sh
npm install @avwx-ts/derive
```

```ts
import { ceilingFtAgl, flightCategory } from "@avwx-ts/derive";

const sky = {
  clouds: [
    { cover: "SCT", baseFtAgl: 800 },
    { cover: "OVC", baseFtAgl: 1200 },
  ],
};
ceilingFtAgl(sky); // 1200
flightCategory({ visibilitySm: 10, ...sky }); // "MVFR"
```

## Flight category

| Category | Visibility        | Ceiling             |
| -------- | ----------------- | ------------------- |
| `LIFR`   | below 1 mile      | below 500 feet      |
| `IFR`    | below 3 miles     | below 1,000 feet    |
| `MVFR`   | up to 5 miles     | up to 3,000 feet    |
| `VFR`    | more than 5 miles | above that, or none |

The worse of the two counts. The category is `undefined` when nothing is known of the visibility or of the sky. As at the Aviation Weather Center, a hidden sky whose vertical visibility is not known counts as no ceiling, so the real category can be worse then.

## Relative humidity

```ts
import { relativeHumidityPct } from "@avwx-ts/derive";

relativeHumidityPct({ temperatureC: 20, dewpointC: 10 }); // 52.5
```

It is the humidity over water, also below freezing. A METAR usually has whole degrees, so the real humidity can differ by some percent.

## Wind on a runway

```ts
import { runwayWind } from "@avwx-ts/derive";

const wind = { windDirectionDeg: 310, windSpeedKt: 20, windGustKt: 30 };
runwayWind(wind, { headingTrueDeg: 280 });
// { headwindKt: 17.3, crosswindKt: 10, headwindGustKt: 26, crosswindGustKt: 15 }
```

- **Both directions are from true north,** as the wind of a METAR and a TAF is. The number of a runway is magnetic, and so is the wind that a tower or an ATIS says. Do not mix them: the difference is more than 15 degrees in some places.
- **A negative headwind is a tailwind,** and a negative crosswind comes from the left.
- **Variable wind has no answer,** and the result is `undefined`, as when the speed or the direction is not known. It can come from any side, so the worst case is its whole speed, or that of its gusts, as a crosswind or as a tailwind.
- **A range of directions is not considered,** such as `250V310` in a METAR. The result is for the main direction, so the crosswind or the tailwind can be stronger at times.
