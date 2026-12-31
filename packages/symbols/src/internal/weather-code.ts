/** Reads the codes for weather of METAR and TAF, such as `-SHRA`. */

/** A group of weather in its parts. */
export interface WeatherCode {
  readonly code: string;
  readonly intensity: "" | "-" | "+";
  readonly isNear: boolean;
  /** Such as `SH`, or nothing. */
  readonly descriptor: string;
  /** Such as `RA`. It is empty after `SH` and `TS` alone. */
  readonly kinds: readonly string[];
}

const KINDS: ReadonlyMap<string, string> = new Map([
  ["DZ", "drizzle"],
  ["RA", "rain"],
  ["SN", "snow"],
  ["SG", "snow grains"],
  ["IC", "ice crystals"],
  ["PL", "ice pellets"],
  ["GR", "hail"],
  ["GS", "small hail"],
  ["UP", "unknown precipitation"],
  ["BR", "mist"],
  ["FG", "fog"],
  ["FU", "smoke"],
  ["VA", "volcanic ash"],
  ["DU", "dust"],
  ["SA", "sand"],
  ["HZ", "haze"],
  ["PY", "spray"],
  ["PO", "dust whirls"],
  ["SQ", "squalls"],
  ["FC", "funnel cloud"],
  ["SS", "sandstorm"],
  ["DS", "duststorm"],
]);

const DESCRIPTORS: ReadonlyMap<string, string> = new Map([
  ["MI", "shallow "],
  ["BC", "patches of "],
  ["PR", "partial "],
  ["DR", "low drifting "],
  ["BL", "blowing "],
  ["FZ", "freezing "],
]);

const INTENSITIES = { "": "", "-": "light ", "+": "heavy " } as const;

const GROUP = new RegExp(
  `^(VC)?([-+])?(MI|BC|PR|DR|BL|SH|TS|FZ)?((?:${[...KINDS.keys()].join("|")})*)$`,
);

/** What says that there is no weather, or that it was not measured. */
const NOTHING = /^(?:NSW|\/+)$/;

/** The groups of `weather`. One that is not known has no kind and no descriptor. */
export function weatherCodes(weather: string): readonly WeatherCode[] {
  return (
    weather
      // Some write `VC RA` or `- TSRA`.
      .replaceAll(/(?<!\S)(VC|[-+])\s+(?=\S)/g, "$1")
      .split(/\s+/)
      .filter((code) => code !== "" && !NOTHING.test(code))
      .map((code) => {
        const [, near = "", sign = "", descriptor = "", kinds = ""] = GROUP.exec(code) ?? [];
        return {
          code,
          intensity: sign === "-" || sign === "+" ? sign : "",
          isNear: near !== "",
          descriptor,
          kinds: kinds.match(/../g) ?? [],
        };
      })
  );
}

/** What `weather` means in English. */
export function labelOf({ code, intensity, isNear, descriptor, kinds }: WeatherCode): string {
  if (descriptor === "" && kinds.length === 0) {
    return `unknown weather, ${code}`;
  }
  if (code === "+FC") {
    return "tornado";
  }
  const names = kinds.map((kind) => KINDS.get(kind)).join(" and ");
  const what = `${INTENSITIES[intensity]}${DESCRIPTORS.get(descriptor) ?? ""}${names}`;
  const near = isNear ? " nearby" : "";
  if (descriptor === "TS") {
    return `thunderstorm${names === "" ? "" : ` with ${what}`}${near}`;
  }
  return `${what}${descriptor === "SH" ? `${names === "" ? "" : " "}showers` : ""}${near}`;
}
