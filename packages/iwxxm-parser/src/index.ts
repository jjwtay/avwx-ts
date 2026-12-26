/**
 * Public API entry point for @avwx-ts/iwxxm-parser: reads any document of IWXXM. Re-exports only.
 *
 * `@avwx-ts/iwxxm-parser/elements` has a parse and a build function for each element.
 */
export { parseIwxxm } from "./internal/parse-iwxxm.js";
export type { ParseOptions } from "./types.js";
