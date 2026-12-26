/** Shared public types of @avwx-ts/awc-parser. */
import type { XmlReadReport } from "@xmlez/adapter";

/** The options of every function that parses. */
export interface ParseOptions {
  /**
   * What happens with content that does not fit the types. `"report"` leaves it out, tells `onReport`
   * and reads on. `"throw"` throws an `XmlDataError` at the first error, and the whole document is lost.
   *
   * With `"report"`, a value that cannot be read is left out, and so is a report without something
   * that it needs. With either, an element that the types do not have is left out, and a document that is
   * not XML, or is another one, throws.
   *
   * @defaultValue `"report"`
   */
  readonly errors?: "report" | "throw";
  /**
   * Is called for all that the document has and the result does not. It does not change what is read,
   * and an error that it throws stops the parsing.
   *
   * @defaultValue None: such content is left out without a sign.
   */
  readonly onReport?: (report: XmlReadReport) => void;
}
