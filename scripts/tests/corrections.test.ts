import { describe, expect, it } from "vitest";

import { corrected } from "../generate/corrections.ts";

const SCHEMA = '<element ref="wx_string"/><element ref="temp_c"/><element ref="temp_c"/>';
const REASON = "AWC leaves it out";

describe("corrected", () => {
  it("replaces what a correction names, and leaves the rest", () => {
    const correction = {
      find: 'ref="wx_string"',
      replace: 'ref="wx_string" minOccurs="0"',
      reason: REASON,
    };
    expect(corrected("a.xsd", SCHEMA, [correction])).toBe(
      SCHEMA.replace('ref="wx_string"', 'ref="wx_string" minOccurs="0"'),
    );
    expect(corrected("a.xsd", SCHEMA, [])).toBe(SCHEMA);
  });

  it("throws when the schema does not have it as often as expected", () => {
    const gone = { find: 'ref="gone"', replace: "", reason: REASON };
    expect(() => corrected("a.xsd", SCHEMA, [gone])).toThrow(
      'a.xsd has changed: expected 1 of "ref="gone"", found 0. The correction was made because: AWC leaves it out',
    );
    const twice = { find: 'ref="temp_c"', replace: 'ref="temp"', reason: REASON };
    expect(() => corrected("a.xsd", SCHEMA, [twice])).toThrow(/expected 1 .* found 2/);
    expect(corrected("a.xsd", SCHEMA, [{ ...twice, times: 2 }])).not.toContain("temp_c");
  });
});
