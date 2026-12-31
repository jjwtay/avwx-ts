/**
 * AWC also finds codes for weather inside of other words of a report: hail (`GR`) in `GRID29013KT`, or
 * sand (`SA`) in the name `LBSA`. So a code is left out when no group for weather in the text has it.
 */
import type { Report } from "../collection.js";

const KINDS = "DZ|RA|SN|SG|IC|PL|PE|GR|GS|UP|BR|FG|FU|VA|DU|SA|HZ|PY|PO|SQ|FC|SS|DS";
const CODES = `MI|BC|PR|DR|BL|SH|TS|FZ|${KINDS}`;

/** What weather can be next to without a space, such as in `3SMBR` or `TSRABKN012`. */
const NEIGHBORS = "VC|RE|KT|MPS|SM|FEW|SCT|BKN|OVC|NSC|SKC|CLR|NSW";

const WORD = new RegExp(`^(?:${CODES}|${NEIGHBORS})+$`);
const PARTS = new RegExp(`${CODES}|${NEIGHBORS}`, "g");

/** The groups that AWC gives. Some have a space after the sign or `VC`. */
const GROUPS = /(?:(?:VC|[-+])\s+)*\S+/g;
const GROUP = new RegExp(`^((?:VC|[-+]|\\s)*)(NSW)?((?:${CODES})+)$`);

/** What means something without another code: a kind of weather, showers or a thunderstorm. */
const WEATHER = new RegExp(`^(?:..)*(?:SH|TS|${KINDS})`);

/** The codes in the words of `text` that have nothing else than groups of a report. */
function codesIn(text: string): ReadonlySet<string> {
  const words = text.split(/[^A-Z]+/).filter((word) => WORD.test(word));
  return new Set(words.flatMap((word) => word.match(PARTS) ?? []));
}

/**
 * `weather` without the codes that `text` does not have, which are reported. It is as AWC gives it when
 * there are none, or no text. Groups that are not known stay.
 */
export function weatherInText(
  weather: string | undefined,
  text: string | undefined,
  report: Report,
): string | undefined {
  if (weather === undefined || text === undefined) {
    return weather;
  }
  const known = codesIn(text);
  const missing = new Set<string>();
  const groups = (weather.match(GROUPS) ?? []).flatMap((group) => {
    const [, before = "", none = "", codes = ""] = GROUP.exec(group) ?? [];
    const all = codes.match(/../g) ?? [];
    const left = all.filter((code) => known.has(code));
    if (left.length === all.length) {
      return [group];
    }
    all.filter((code) => !known.has(code)).forEach((code) => missing.add(code));
    const rest = left.join("");
    return none !== "" || WEATHER.test(rest) ? [`${before}${none}${rest}`] : [];
  });
  if (missing.size === 0) {
    return weather;
  }
  report(`has weather that is not in its text, ${[...missing].join(" ")}`, ".wx_string");
  return groups.join(" ");
}
