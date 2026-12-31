/**
 * Entry point `@avwx-ts/iwxxm-parser/elements`: a parse and a build function for each global element of
 * IWXXM and of the schemas that it uses, typed by `@avwx-ts/iwxxm`. Re-exports only.
 *
 * They read what the schemas allow. For documents of the Aviation Weather Center, give them the
 * adapter that `repairingAdapter` makes, and for older versions of IWXXM that of `convertingAdapter`.
 */
export * from "./generated/iwxxm.xml.js";
export { convertingAdapter } from "./internal/converting-adapter.js";
export { repairingAdapter } from "./internal/repairing-adapter.js";
