/**
 * Public API entry point for what all products of @avwx-ts/awc-parser share. Re-exports only.
 *
 * Each product has an entry point of its own, such as `@avwx-ts/awc-parser/metar`.
 */
export { AwcError } from "./internal/awc-error.js";
export type { ParseOptions } from "./types.js";
