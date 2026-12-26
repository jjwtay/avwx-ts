import type { GAIRMET, Response as GairmetResponse } from "@avwx-ts/awc/gairmet";
import type { METAR, Response as MetarResponse } from "@avwx-ts/awc/metar";
import type { AircraftReport } from "@avwx-ts/awc/pirep";
import type { SIGMET } from "@avwx-ts/awc/sigmet";
import type { Station } from "@avwx-ts/awc/station";
import type { Forecast, TAF } from "@avwx-ts/awc/taf";
import { describe, expectTypeOf, it } from "vitest";

describe("@avwx-ts/awc", () => {
  it("has the reports in the data of a response", () => {
    expectTypeOf<MetarResponse["data"]["METAR"]>().toEqualTypeOf<readonly METAR[] | undefined>();
    expectTypeOf<GairmetResponse["data"]["GAIRMET"]>().toEqualTypeOf<
      readonly GAIRMET[] | undefined
    >();
    expectTypeOf<TAF["forecast"]>().toEqualTypeOf<readonly Forecast[] | undefined>();
  });

  it("has numbers where the schema has them, and text where AWC writes 10+", () => {
    expectTypeOf<METAR["temp_c"]>().toEqualTypeOf<number | undefined>();
    expectTypeOf<METAR["visibility_statute_mi"]>().toEqualTypeOf<string | undefined>();
    expectTypeOf<SIGMET["movement_spd_kt"]>().toEqualTypeOf<number | undefined>();
  });

  it("does not require what AWC leaves out", () => {
    expectTypeOf<AircraftReport["wx_string"]>().toEqualTypeOf<string | undefined>();
    expectTypeOf<Station["icao_id"]>().toEqualTypeOf<string | undefined>();
    expectTypeOf<Station["longitude"]>().toEqualTypeOf<number | undefined>();
  });

  it("has the names that G-AIRMETs really have", () => {
    expectTypeOf<GAIRMET["receipt_time"]>().toEqualTypeOf<string>();
    expectTypeOf<
      GAIRMET["roughly_the_number_of_hours_between_the_issue_time_and_the_valid_time"]
    >().toEqualTypeOf<number>();
    expectTypeOf<GAIRMET>().not.toHaveProperty("receiptTime");
  });
});
