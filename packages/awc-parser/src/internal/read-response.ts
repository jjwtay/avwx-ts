import type { XmlAdapter, XmlReadOptions } from "@xmlez/adapter";

import type { ParseOptions } from "../types.js";
import { AwcError } from "./awc-error.js";
import { errorsIn } from "./errors-in.js";
import { parsedAdapter } from "./parsed-adapter.js";

/**
 * The options of the generated parsers, from those of the public functions. Without an
 * `onReport` they are told not to make reports, which reads the same in less time.
 */
function readOptions({ errors = "report", onReport }: ParseOptions = {}): XmlReadOptions {
  const emptyScalars = errors === "report" ? "absent" : "error";
  return onReport === undefined
    ? { errors: errors === "report" ? "ignore" : errors, emptyScalars }
    : { errors, onReport, emptyScalars };
}

/** Reads a response with the generated `parse`, and throws the errors of AWC. */
export function readResponse<T>(
  parse: (xml: string, adapter: XmlAdapter, options: XmlReadOptions) => T,
  xml: string,
  adapter: XmlAdapter,
  options?: ParseOptions,
): T {
  const document = adapter.parse(xml);
  const errors = errorsIn(document[0]);
  if (errors !== undefined) {
    throw new AwcError(errors);
  }
  return parse(xml, parsedAdapter(adapter, document), readOptions(options));
}
