/**
 * Reads the cache files of the Aviation Weather Center, which have all current reports, and fails when
 * something in them is not read, or is not the same after writing it. Then what AWC sends has changed,
 * and `scripts/generate/` needs another correction.
 *
 * It is not a part of `npm run check`, so that AWC being down never blocks a change. Run it with
 * `npm run check:live`, which builds the packages first.
 */
import { isDeepStrictEqual } from "node:util";
import process from "node:process";
import { gunzipSync } from "node:zlib";

import type { ParseOptions } from "@avwx-ts/awc-parser";
import { buildGairmets, parseGairmets } from "@avwx-ts/awc-parser/gairmet";
import { buildMetars, parseMetars } from "@avwx-ts/awc-parser/metar";
import { buildPireps, parsePireps } from "@avwx-ts/awc-parser/pirep";
import { buildSigmets, parseSigmets } from "@avwx-ts/awc-parser/sigmet";
import { buildStations, parseStations } from "@avwx-ts/awc-parser/station";
import { buildTafs, parseTafs } from "@avwx-ts/awc-parser/taf";
import { getCacheUrl, type Product } from "@avwx-ts/request";
import type { XmlAdapter } from "@xmlez/adapter";
import { saxAdapter } from "@xmlez/adapter-sax";

const TIMEOUT_MS = 30_000;
const SHOWN = 10;

/** What is wrong with the current file of `product`, one line for each kind of problem. */
async function problemsOf<T extends { readonly data: object }>(
  product: Product,
  parse: (xml: string, adapter: XmlAdapter, options: ParseOptions) => T,
  build: (response: T, adapter: XmlAdapter) => string,
): Promise<readonly string[]> {
  const response = await fetch(getCacheUrl(product), {
    headers: { "user-agent": "avwx-ts-check" },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) {
    throw new Error(`${product}: HTTP ${response.status}`);
  }
  const xml = gunzipSync(Buffer.from(await response.arrayBuffer())).toString("utf8");
  const counts = new Map<string, number>();
  const read = parse(xml, saxAdapter, {
    onReport: ({ path, message }) => {
      const text = `${path.replace(/\[\d+\]/g, "")}: ${message}`;
      counts.set(text, (counts.get(text) ?? 0) + 1);
    },
  });
  const reports = Object.values(read.data).find(Array.isArray)?.length ?? 0;
  const sent = Number(/num_results="(\d+)"/.exec(xml)?.[1]);
  console.log(`${product}: read ${reports} of ${sent}`);
  return [
    ...[...counts].slice(0, SHOWN).map(([text, count]) => `${count} times ${text}`),
    ...(reports === sent ? [] : [`${sent - reports} reports are missing`]),
    ...(isDeepStrictEqual(parse(build(read, saxAdapter), saxAdapter, {}), read)
      ? []
      : ["is not the same after writing it"]),
  ].map((problem) => `${product}: ${problem}`);
}

const problems = (
  await Promise.all([
    problemsOf("metar", parseMetars, buildMetars),
    problemsOf("taf", parseTafs, buildTafs),
    problemsOf("pirep", parsePireps, buildPireps),
    problemsOf("sigmet", parseSigmets, buildSigmets),
    problemsOf("gairmet", parseGairmets, buildGairmets),
    problemsOf("station", parseStations, buildStations),
  ])
).flat();

for (const problem of problems) {
  console.error(problem);
}
process.exitCode = problems.length === 0 ? 0 : 1;
