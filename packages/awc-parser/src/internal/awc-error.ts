import { XmlDataError } from "@xmlez/adapter";

/**
 * Is thrown when the Aviation Weather Center answers with errors in place of data. It is an
 * `XmlDataError` of `@xmlez/adapter`, as for any other document that was not asked for.
 */
export class AwcError extends XmlDataError {
  override readonly name = "AwcError";
  /** What AWC says, one text for each error. */
  readonly errors: readonly string[];

  /** @param errors - What AWC says. */
  constructor(errors: readonly string[]) {
    super(
      "/response",
      errors.length === 0
        ? "AWC sent no data, and does not say why"
        : `AWC reports an error: ${errors.join("; ")}`,
    );
    this.errors = errors;
  }
}
