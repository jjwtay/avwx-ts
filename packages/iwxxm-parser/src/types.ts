/** Shared public types of @avwx-ts/iwxxm-parser. */
import type { XmlReadReport } from "@xmlez/adapter";

/** The options of every function that parses. */
export interface ParseOptions {
  /**
   * What happens with content that does not fit the types. `"report"` leaves it out, tells `onReport`
   * and reads on. `"throw"` throws an `XmlDataError` at the first error, and the whole document is lost.
   *
   * With `"report"`, a value that cannot be read is left out, and so is a report without something
   * that it needs, or one of a version of IWXXM that is not read, in a bulletin. With either, an
   * element that the types do not have is left out, and a document that is not XML, or is another one,
   * throws.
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
  /**
   * Whether what the Aviation Weather Center writes in another way is repaired; `repairingAdapter` of
   * `@avwx-ts/iwxxm-parser/elements` says what. Use `false` for what the build functions wrote from
   * such a report: it is repaired already, and would be changed a second time.
   *
   * @defaultValue `true`
   */
  readonly repairs?: boolean;
  /**
   * Whether reports of IWXXM 3.0, 2021-2 and 2023-1 are converted to 2025-2; `convertingAdapter` of
   * `@avwx-ts/iwxxm-parser/elements` says how. With `false`, one of them is not read: it throws when it
   * is the whole document, and is left out of a bulletin.
   *
   * @defaultValue `true`
   */
  readonly olderVersions?: boolean;
}
