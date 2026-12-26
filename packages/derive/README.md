# @avwx-ts/derive

Calculates what aviation weather does not say itself: the ceiling, and the flight category of the National Weather Service of the United States. It takes plain objects, so the weather can come from anywhere, and has no dependencies.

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

| Category | Visibility        | Ceiling             |
| -------- | ----------------- | ------------------- |
| `LIFR`   | below 1 mile      | below 500 feet      |
| `IFR`    | below 3 miles     | below 1,000 feet    |
| `MVFR`   | up to 5 miles     | up to 3,000 feet    |
| `VFR`    | more than 5 miles | above that, or none |

The worse of the two counts. The category is `undefined` when nothing is known of the visibility or of the sky. As at the Aviation Weather Center, a hidden sky whose vertical visibility is not known counts as no ceiling, so the real category can be worse then.
